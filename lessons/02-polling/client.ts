import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

// บท 02: Polling: ถามซ้ำทุก N วินาที (ฝั่ง client)
// ฝึก: setInterval
// polling คือถาม server ซ้ำทุก N ms
// ยิ่งถามถี่ request ยิ่งมาก แม้ประกาศจะเหมือนเดิม
// เก็บ timer ไว้ให้ stopPolling หยุดการถามซ้ำได้

type State = {
  notice: { text: string; version: number };
  timer: ReturnType<typeof setInterval> | null;
  loadNotice: (url: string) => Promise<void>;
  stopPolling: () => void;
  startPolling: (url: string, ms: number) => void;
};
export const useLesson = create<State>()((set, get) => ({
  notice: { text: '-', version: 0 },
  timer: null,
  // ตัวอย่าง: ขอประกาศจาก server หนึ่งครั้ง
  loadNotice: async (url) => {
    const response = await fetch(`${url}/lesson02/notice`);
    set({ notice: await response.json() });
  },

  stopPolling: () => {
    const { timer } = get();
    if (timer !== null) clearInterval(timer);
    set({ timer: null });
  },

  startPolling: (url, ms) => {
    // ข้อ 1: ขอประกาศซ้ำทุก ms และเก็บ timer ลงใน state
    // แนวทาง: ดู loadNotice แล้วคิดว่าจะส่งฟังก์ชันแบบไหนให้ setInterval
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void url;
    void ms;
  },
}));
