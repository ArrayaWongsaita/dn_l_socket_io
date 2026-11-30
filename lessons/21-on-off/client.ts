// บท 21: ติดและถอด listener (ฝั่ง client)
// ฝึก: socket.on และ socket.off(event, handler)
// on ผูก function กับ event ที่จะฟัง
// off รับ function ตัวเดิมเพื่อถอดเฉพาะตัวนั้น
// ถ้าให้แค่ชื่อ event จะถอดทุก listener ของ event นั้น

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  status: 'ยังไม่ต่อ' | 'กำลังต่อ' | 'ต่อแล้ว';
  news: string[];
  listening: boolean;
  init: (url: string) => void;
  connect: () => void;
  listen: () => void;
  stopListening: () => void;
};

let handler: (text: string) => void;

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  status: 'ยังไม่ต่อ',
  news: [],
  listening: false,
  // ตัวอย่าง: ต่อสำเร็จแล้วถอด listener ที่อัปเดตสถานะ
  init: (url) => {
    const socket = io(`${url}/lesson21`, { autoConnect: false });
    const onConnect = () => {
      set({ status: 'ต่อแล้ว' });
      socket.off('connect', onConnect);
    };
    socket.on('connect', onConnect);
    set({ socket });
  },
  connect: () => {
    set({ status: 'กำลังต่อ' });
    get().socket?.connect();
  },
  listen: () => {
    const socket = get().socket!;
    const onAnnounce = (text: string) => set((s) => ({ news: [...s.news, text] }));
    handler = onAnnounce;
    socket.on('announce', onAnnounce);
    set({ listening: true });
  },
  stopListening: () => {
    // ข้อ 1: ถอดเฉพาะ listener ที่เก็บข่าว แล้วเปลี่ยนสถานะเป็นหยุดฟัง
    // แนวทาง: off ต้องรับ function ตัวเดียวกับที่ใช้ on
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void handler;
  },
}));
