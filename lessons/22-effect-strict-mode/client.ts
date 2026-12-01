// บท 22: useEffect, cleanup และ Strict Mode (ฝั่ง client)
// ฝึก: useEffect และการคืน cleanup
// useEffect เริ่มงานเมื่อ component แสดงบนหน้า
// React เรียก function ที่คืนมาจาก effect ตอน cleanup
// Strict Mode ใน dev ลองเริ่ม → cleanup → เริ่มอีกครั้ง

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  news: string[];
  init: (url: string) => void;
  connect: () => () => void;
  listen: () => void;
  stopListening: () => void;
  start: (url: string) => () => void;
};

let handler: (text: string) => void;

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  connected: false,
  news: [],
  init: (url) => {
    if (get().socket) return;
    const socket = io(`${url}/lesson22`, { autoConnect: false });
    socket.on('connect', () => set({ connected: true }));
    socket.on('disconnect', () => set({ connected: false }));
    set({ socket });
  },
  // ตัวอย่าง: เปิดสายแล้วคืน function สำหรับปิดสาย
  connect: () => {
    const socket = get().socket!;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  },
  listen: () => {
    handler = (text) => set((state) => ({ news: [...state.news, text] }));
    get().socket!.on('announce', handler);
  },
  stopListening: () => {
    get().socket!.off('announce', handler);
  },
  start: (url) => {
    get().init(url);
    get().connect();
    get().listen();
    // ข้อ 1: คืน cleanup ที่หยุดฟังข่าวและปิดสาย
    // แนวทาง: useEffect เรียก function ที่คืนมาตอนถอด component ลองดู action ที่ให้มา
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    return () => {};
  },
}));
