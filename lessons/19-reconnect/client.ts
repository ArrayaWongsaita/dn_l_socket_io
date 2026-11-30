// บท 19: reconnect: ต่อใหม่ให้เอง (ฝั่ง client)
// ฝึก: socket.io.on('reconnect_attempt')
// ถ้า transport หลุด Socket.IO จะพยายามต่อใหม่เอง
// event reconnect_attempt มาเมื่อกำลังจะลองต่อใหม่
// event นี้มาจาก manager ที่อยู่ใน socket.io

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  reason: string;
  connects: number;
  attempts: number;
  connect: (url: string) => void;
  leave: () => void;
  hello: () => Promise<string>;
  kick: () => void;
  drop: () => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  connected: false,
  reason: '-',
  connects: 0,
  attempts: 0,
  connect: (url) => {
    const socket = io(`${url}/lesson19`, { reconnectionDelay: 50 });
    set({ socket });
    socket.on('connect', () => set((s) => ({ connected: true, connects: s.connects + 1 })));
    socket.on('disconnect', () => set({ connected: false }));
    socket.on('disconnect', (reason) => set({ reason }));

    // ตัวอย่าง: พิมพ์ลำดับครั้งที่ลองต่อใหม่
    socket.io.on('reconnect_attempt', (attempt) => console.log('reconnect_attempt ได้:', attempt));

    // ข้อ 1: เพิ่มตัวนับ attempts ทุกครั้งที่ Socket.IO พยายามต่อใหม่
    // แนวทาง: Socket.IO ต่อใหม่ให้เอง ถ้าอยากรู้ว่าพยายามกี่ครั้ง ฟัง event ของ socket.io (manager) ชื่อ reconnect_attempt
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
  },
  leave: () => get().socket?.disconnect(),
  hello: () => get().socket!.timeout(4000).emitWithAck('hello'),
  kick: () => get().socket!.emit('kick'),
  drop: () => get().socket!.emit('drop'),
}));
