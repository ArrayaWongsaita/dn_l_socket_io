// บท 12: io(): ต่อเข้า namespace (ฝั่ง client)
// ฝึก: io()
// ที่อยู่เต็มคือ url ของ server ต่อด้วยชื่อ namespace ที่มี / นำหน้า
// io() สร้าง socket และเริ่มต่อให้เอง
// ปกติเริ่มด้วย polling แล้วค่อย upgrade เป็น WebSocket
// new WebSocket คุยกับ Socket.IO ไม่ได้ (บท 09)
// emitWithAck ให้มาแล้ว บท 28 อธิบาย

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  reply: string;
  openExample: (address: string) => Socket;
  ask: (event: string) => Promise<void>;
  connect: (url: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  reply: '-',

  // ตัวอย่าง: สร้าง socket เมื่อมีที่อยู่เต็มแล้ว
  openExample: (address) => io(address, { forceNew: true, reconnection: false }),

  ask: async (event) => set({ reply: await get().socket!.emitWithAck(event) }),

  connect: (url) => {
    // ข้อ 1: สร้าง socket ที่ต่อเข้า lesson12 แล้วเก็บไว้ใน state
    // แนวทาง: io() รับที่อยู่เต็ม: url ของ server ต่อท้ายด้วยชื่อ namespace (มี / นำหน้า)
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void url;
  },
}));
