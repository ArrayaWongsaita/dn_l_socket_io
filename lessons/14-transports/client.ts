// บท 14: สายที่ใช้: polling แล้ว upgrade (ฝั่ง client)
// ฝึก: socket.io.engine, transport.name, once('upgrade')
// Socket.IO เริ่มด้วย polling แล้วลองเปลี่ยนเป็น WebSocket
// engine ดูแลสายที่ใช้ส่งข้อมูล
// transport.name คือชื่อสายที่ใช้
import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  id: string;
  transports: string[];
  reply: string;
  ask: (event: string) => Promise<void>;
  connect: (url: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  id: '',
  transports: [],
  reply: '-',
  ask: async (event) => set({ reply: await get().socket!.emitWithAck(event) }),
  connect: (url) => {
    const socket = io(`${url}/lesson14`);
    set({ socket });
    socket.once('connect', () => set({ id: socket.id! }));
    const addTransport = (name: string) => set((state) => ({ transports: [...state.transports, name] }));
    socket.io.on('open', () => {
      // ตัวอย่าง: จดชื่อสายแรกที่ engine ใช้
      addTransport(socket.io.engine.transport.name);
      // ข้อ 1: จดชื่อสายใหม่เมื่อเปลี่ยนสายสำเร็จ
      // แนวทาง: engine ส่ง event 'upgrade' มาพร้อม transport ตัวใหม่; อ่านชื่อจาก .name
      // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
      todo(1);
      return;
    });
  },
}));
