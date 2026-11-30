// บท 17: client เห็นว่าสายหลุดเพราะอะไร (ฝั่ง client)
// ฝึก: on('disconnect', reason)
// client ได้ event disconnect เมื่อสายหลุดหรือปิดสายเอง
// reason คือข้อความที่บอกว่าสายหลุดเพราะอะไร
// อ่าน reason ได้จาก argument แรกของ callback

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  reason: string;
  connect: (url: string) => void;
  leave: () => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  connected: false,
  reason: '-',
  connect: (url) => {
    const socket = io(`${url}/lesson17`);
    set({ socket });
    socket.on('connect', () => set({ connected: true }));

    // ตัวอย่าง: เมื่อสายหลุด ให้สถานะเป็น false
    socket.on('disconnect', () => set({ connected: false }));

    // ข้อ 1: เก็บ reason ที่ได้รับลงใน store เมื่อสายหลุด
    // แนวทาง: event disconnect ส่ง reason มาเป็นข้อความ บอกว่าสายหลุดเพราะอะไร
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
  },
  leave: () => get().socket?.disconnect(),
}));
