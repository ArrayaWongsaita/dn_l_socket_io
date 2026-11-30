import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { HelloReply, Welcome } from './server.ts';

// บท 08: Server ส่งหา Client (ฝั่ง client)
//
// ฝึก: socket.on / socket.off, setTimeout / clearTimeout
//
// server ส่ง event มาได้ทุกเมื่อ client จึงต้องติดตัวฟังไว้ก่อน แล้วค่อยต่อหรือค่อย emit
// event ที่มาถึงตอนยังไม่มีใครฟังจะหายไป ไม่มีใครเก็บไว้ให้
// 'hello' กับ 'hello:reply' เป็นคนละ event: ฟังคำตอบให้เรียบร้อยก่อนส่งคำถาม
//
// ตัวอย่าง: start ติดตัวฟัง 'welcome' ก่อน connect แล้วคืนฟังก์ชันไว้เลิกฟังและตัดสาย
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 08 (page.tsx) จบในไฟล์เดียว
// - state: socket, welcome, myId, name, reply (หน้าเว็บอ่านค่าไปแสดง)
// - action: start, connect, askWhoami, setName, sayHello (ข้อ 3)

type LessonState = {
  socket: Socket | null;
  welcome: Welcome | null;
  myId: string | null;
  name: string;
  reply: string | null;
  start: (url: string) => () => void;
  connect: () => void;
  askWhoami: () => void;
  setName: (name: string) => void;
  sayHello: (name: string) => Promise<HelloReply>;
};

const initialState = { socket: null, welcome: null, myId: null, name: '', reply: null };

export const useLesson = create<LessonState>((set, get) => ({
  ...initialState,

  start: (url) => {
    const socket = io(`${url}/lesson08`, { autoConnect: false });
    const onWelcome = (welcome: Welcome) => set({ welcome });
    const onWhoami = ({ id }: { id: string }) => set({ myId: id });
    socket.on('welcome', onWelcome);
    socket.on('whoami:reply', onWhoami);
    set({ socket });

    return () => {
      socket.off('welcome', onWelcome);
      socket.off('whoami:reply', onWhoami);
      socket.disconnect();
      set(initialState);
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  askWhoami: () => {
    const socket = get().socket;
    if (socket?.connected) socket.emit('whoami');
  },

  setName: (name) => set({ name }),

  sayHello: async (name) => {
    const socket = get().socket;
    if (!socket?.connected) throw new Error('ยังไม่ได้ต่อ server');

    try {
      const reply = await new Promise<HelloReply>((resolve, reject) => {
        // ข้อ 3: ส่ง 'hello' พร้อม { name } แล้วรอ 'hello:reply' ตัวถัดไป ไม่เกิน 2 วินาที
        // แนวทาง: ติดตัวฟังก่อน emit; ได้คำตอบหรือหมดเวลา ให้ off ตัวฟังตัวเดิมและ clearTimeout
        const onReply = (reply: HelloReply) => {
          clearTimeout(timer);
          socket.off('hello:reply', onReply);
          resolve(reply);
        };
        const timer = setTimeout(() => {
          clearTimeout(timer);
          socket.off('hello:reply', onReply);
          reject(new Error('ไม่ได้ hello:reply ภายใน 2 วินาที'));
        }, 2000);
        socket.on('hello:reply', onReply);
        socket.emit('hello', { name });
      });
      set({ reply: reply.text });
      return reply;
    } catch (error) {
      set({ reply: 'ไม่มี hello:reply ใน 2 วินาที (ทำข้อ 2 หรือยัง?)' });
      throw error;
    }
  },
}));
