// บท 13: รอ connect แล้วอ่าน socket.id (ฝั่ง client)
// ฝึก: once('connect'), socket.id
// io() คืน socket ทันที ส่วน event connect มาตอนต่อติด
// once เรียกตัวฟังแค่ครั้งเดียว
// socket.id มีค่าหลังต่อติด

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  id: string;
  reply: string;
  openExample: (address: string, showId: (id: string) => void) => Socket;
  ask: (event: string) => Promise<void>;
  connect: (url: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  id: '',
  reply: '-',
  // ตัวอย่าง: ส่ง id ให้คนเรียกเมื่อ socket ต่อติด
  openExample: (address, showId) => {
    const socket = io(address, { forceNew: true, reconnection: false });
    socket.once('connect', () => showId(socket.id!));
    return socket;
  },
  ask: async (event) => set({ reply: await get().socket!.emitWithAck(event) }),

  connect: (url) => {
    const socket = io(`${url}/lesson13`);
    set({ socket });
    // ข้อ 1: เก็บ socket.id ใน state เมื่อ socket ต่อติด
    // แนวทาง: ฟัง event connect ของ socket ด้วย once แล้ว set id; id มีค่าหลังต่อติดเท่านั้น
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
  },
}));
