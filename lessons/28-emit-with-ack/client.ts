// บท 28: client ถามแล้วรอคำตอบ (ฝั่ง client)
// ฝึก: emitWithAck
// ส่ง event ไปถาม server
// emitWithAck คืน Promise ของคำตอบ
// await รอค่าที่ handler return กลับมา

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  pingReply: string;
  answer: string;
  connect: (url: string) => void;
  ping: () => Promise<void>;
  add: (a: number, b: number) => Promise<void>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  pingReply: '-',
  answer: '-',

  connect: (url) => set({ socket: io(`${url}/lesson28`, { reconnection: false }) }),

  // ตัวอย่าง: ถาม ping แล้วเก็บคำตอบ
  ping: async () => set({ pingReply: await get().socket!.emitWithAck('ping') }),

  add: async (a, b) => {
    // ข้อ 1: ถาม math:add ด้วย a กับ b แล้วเก็บคำตอบเป็นข้อความใน answer
    // แนวทาง: emitWithAck ส่งแล้วรอ return ของ handler; ใช้ await
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void a;
    void b;
  },
}));
