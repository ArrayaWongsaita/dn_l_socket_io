// บท 33: client รอทั้ง ack และ error (ฝั่ง client)
// ฝึก: ฟัง event exception คู่กับ emitWithAck
// ถ้า handler ตอบปกติ ack มาถึงและได้คำตอบ
// ถ้า handler throw Nest ส่ง event exception มาแทน และไม่มี ack
// จึงต้องฟัง exception ไว้ด้วย ไม่ใช่รอแต่ ack

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  result: string;
  error: string;
  connect: (url: string) => void;
  div: (a: number, b: number) => Promise<void>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  result: '-',
  error: '-',

  connect: (url) => {
    const socket = io(`${url}/lesson33`, { reconnection: false });
    set({ socket });
    // ข้อ 1: ฟัง event exception แล้วเก็บข้อความจาก server ลง error
    // แนวทาง: Nest ส่ง event ชื่อ exception พร้อม { status, message } เมื่อ handler throw; ใช้ on ที่ connect
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void socket;
  },

  // ตัวอย่าง: ถาม math:div รอ ack ไม่เกิน 500 ms แล้วเก็บคำตอบ
  div: async (a, b) => {
    set({ result: '-', error: '-' });
    try {
      set({ result: String(await get().socket!.timeout(500).emitWithAck('math:div', { a, b })) });
    } catch {
      // ไม่มี ack: server ที่ throw ส่ง event exception มาแทน (ข้อ 1 เก็บข้อความไว้)
    }
  },
}));
