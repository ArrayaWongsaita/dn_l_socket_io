import type { Socket } from 'socket.io-client';
import { create } from 'zustand';
import { connectLesson, waitForConnect } from './client.ts';

// บท 04: state ของหน้าเว็บ เก็บใน zustand store (ไม่ต้องแก้ไฟล์นี้)
// ค่าที่หน้าเว็บแสดงอยู่ใน state ส่วนคำสั่งของ socket อยู่ใน action ชื่อ connect และ ask

type LessonState = {
  socket: Socket | null;
  id: string; // socket.id ที่ server ตั้งให้ ว่างจนกว่าจะต่อติด
  transport: string; // เริ่มที่ 'polling' แล้วเปลี่ยนเป็น 'websocket' หลัง upgrade
  reply: string; // คำตอบล่าสุดที่ server ส่งกลับมา
  connect: (url: string) => void;
  ask: (event: string) => Promise<void>;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  id: '',
  transport: '-',
  reply: '-',

  connect: (url) => {
    const socket = connectLesson(url);
    set({ socket });
    waitForConnect(socket).then((id) => set({ id }));
    socket.io.on('open', () => {
      set({ transport: socket.io.engine.transport.name });
      socket.io.engine.once('upgrade', (transport) => set({ transport: transport.name }));
    });
  },

  ask: async (event) => {
    set({ reply: 'รอคำตอบ…' });
    set({ reply: await get().socket!.emitWithAck(event) });
  },
}));
