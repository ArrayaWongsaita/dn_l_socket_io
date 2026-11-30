// บท 29: รอ ack ได้ไม่เกินกี่ ms (ฝั่ง client)
// ฝึก: socket.timeout(ms)
// timeout จำกัดเวลารอ ack ของการส่งครั้งนี้
// ถ้า ack มาทัน await จะได้คำตอบ
// ถ้าเลยเวลา Promise จะ reject

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  pingReply: string;
  answer: string;
  result: string;
  connect: (url: string) => void;
  ping: () => Promise<void>;
  add: (a: number, b: number) => Promise<void>;
  askSlow: () => Promise<void>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  pingReply: '-',
  answer: '-',
  result: '-',

  connect: (url) => set({ socket: io(`${url}/lesson29`, {
    reconnection: false,
    // ackTimeout ใน io() ตั้งเวลารอ ack เริ่มต้นให้ socket
  }) }),

  // ตัวอย่าง: ถาม ping แล้วรอคำตอบได้ไม่เกิน 1 วินาที
  ping: async () => {
    try {
      set({ pingReply: await get().socket!.timeout(1000).emitWithAck('ping') });
    } catch (error) {
      set({ pingReply: String(error) });
    }
  },

  add: async (a, b) => set({ answer: String(await get().socket!.emitWithAck('math:add', { a, b })) }),

  askSlow: async () => {
    // ข้อ 1: ถาม slow รอไม่เกิน 200 ms เก็บคำตอบใน result หรือเก็บ 'หมดเวลา' เมื่อรอเกิน
    // แนวทาง: timeout(ms) คืน socket ที่รอไม่เกิน ms ก่อนต่อ emitWithAck ถ้าเลยเวลาจะ reject
    try {
      set({ result: await get().socket!.timeout(200).emitWithAck('slow') });
    } catch {
      set({ result: 'หมดเวลา' });
    }
  },
}));
