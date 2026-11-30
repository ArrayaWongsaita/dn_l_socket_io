// บท 09: Acknowledgement (ฝั่ง client)
// ฝึก: callback ตัวท้ายของ emit, socket.emitWithAck, socket.timeout(ms), ackTimeout
//
// ack คือคำตอบของคำถามข้อนั้น: Socket.IO เรียก callback ที่แนบไปกับ emit หรือ resolve
// Promise ของ emitWithAck ที่คู่กับคำขอนั้น ไม่ต้องตั้งชื่อ event ตอบกลับ และไม่ปนกับข้ออื่น
// socket.timeout(ms) จำกัดเวลาเฉพาะ emit นั้น
// ส่วน io(url, { ackTimeout }) เป็นเวลารอเริ่มต้นของทุก emit ที่ขอ ack
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 09 (page.tsx) จบในไฟล์เดียว
// - state: socket, a, b, answer (หน้าเว็บอ่านค่าไปแสดง)
// - action: start, connect, setA, setB ใช้ต่อ server และเก็บช่องกรอก
// - ตัวอย่าง: squareWithCallback ขอ ack ด้วย callback ตัวท้ายของ emit (เขียนไว้ให้แล้ว)
// - ข้อ 2 อยู่ใน add, ข้อ 3 อยู่ใน askWithTimeout

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { AddReply, SquareReply } from './server.ts';

type LessonState = {
  socket: Socket | null;
  a: string;
  b: string;
  answer: string;
  start: (url: string) => () => void;
  connect: () => void;
  setA: (value: string) => void;
  setB: (value: string) => void;
  squareWithCallback: (n: number | string) => Promise<SquareReply>;
  add: (a: number | string, b: number) => Promise<AddReply>;
  askWithTimeout: <T>(event: string, data: unknown, timeoutMs: number) => Promise<T | 'timeout'>;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  a: '2',
  b: '3',
  answer: '-',

  start: (url) => {
    const socket = io(url + '/lesson09', { autoConnect: false });
    set({ socket, a: '2', b: '3', answer: '-' });
    return () => {
      socket.disconnect();
      set({ socket: null });
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  setA: (value) => set({ a: value }),
  setB: (value) => set({ b: value }),

  // ตัวอย่าง: Socket.IO เรียก callback ตัวท้ายเมื่อได้ ack
  squareWithCallback: (n) => {
    const socket = get().socket!;
    // คืน Promise ให้หน้าเว็บรอเขียน log เมื่อ callback ได้คำตอบ
    return new Promise<SquareReply>((resolve) => {
      socket.emit('math:square', n, (reply: SquareReply) => {
        set({ answer: `math:square: ${JSON.stringify(reply)}` });
        resolve(reply);
      });
    });
  },

  add: async (a, b) => {
    const socket = get().socket!;
    set({ answer: 'กำลังรอคำตอบ... (ถ้ารอนานไม่มีมา: ทำข้อ 1 และข้อ 2 หรือยัง?)' });

    // ข้อ 2: ถาม math:add ว่า a + b ได้เท่าไร แล้วเก็บ ack ไว้ใน reply
    // แนวทาง: ใช้ emitWithAck รอคำตอบ ส่ง a กับ b รวมเป็น object เดียวตามที่ gateway อ่าน
    const reply: AddReply = await socket.emitWithAck('math:add', { a, b });

    set({ answer: `math:add: ${JSON.stringify(reply)}` });
    return reply;
  },

  askWithTimeout: async <T>(event: string, data: unknown, timeoutMs: number) => {
    const socket = get().socket!;
    set({ answer: `กำลังรอ ${event} ไม่เกิน ${timeoutMs} ms...` });

    // ข้อ 3: ส่ง event กับ data แล้วเก็บ ack ใน reply ถ้ารอเกิน timeoutMs ให้ได้ 'timeout'
    // แนวทาง: ตั้งเวลาของ emit นี้ด้วย socket.timeout แล้วจับ Promise ที่ reject ให้คืน 'timeout'
    const request = socket.timeout(timeoutMs).emitWithAck(event, data);
    const reply: T | 'timeout' = await request.catch(() => 'timeout');

    const answer = reply === 'timeout'
      ? `${event}: timeout (รอ ${timeoutMs} ms แล้วไม่มีคำตอบ)`
      : `${event}: ${JSON.stringify(reply)}`;
    set({ answer });
    return reply;
  },
}));
