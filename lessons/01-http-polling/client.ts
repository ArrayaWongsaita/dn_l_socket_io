import { create } from 'zustand';
import type { Notice, Stats } from './server.ts';

// บท 01: HTTP กับ polling (ฝั่ง client)
// ฝึก: fetch แบบ GET/POST, setInterval, clearInterval
//
// HTTP ตอบได้ทีละครั้ง browser จึงต้องถามซ้ำเองทุกพักหนึ่ง (polling) แล้วนับว่าถามเปล่าไปกี่ครั้ง
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 01 (page.tsx) จบในไฟล์เดียว
// state: notice, asked, changed, stats, timer (หน้าเว็บอ่านไปแสดง)
// action: loadStats คือตัวอย่าง, load/post/startPolling คือข้อ 1-3

type LessonState = {
  notice: Notice | null; // ประกาศล่าสุดที่ได้มา (null = ยังไม่เคยถาม)
  asked: number; // ถาม GET /notice สำเร็จไปแล้วกี่ครั้ง
  changed: number; // ในนั้นเป็นของใหม่ (version เปลี่ยน) กี่ครั้ง
  stats: Stats | null; // ผลของ GET /lesson01/stats ที่กดดู
  timer: ReturnType<typeof setInterval> | null; // timer ของ polling เก็บไว้ให้ stopPolling หยุด
  loadStats: (baseUrl: string) => Promise<void>;
  load: (baseUrl: string) => Promise<void>;
  post: (baseUrl: string, text: string) => Promise<Notice>;
  startPolling: (baseUrl: string, everyMs: number) => void;
  stopPolling: () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  notice: null,
  asked: 0,
  changed: 0,
  stats: null,
  timer: null,

  // ตัวอย่าง: ขอสถิติจาก server ด้วย GET (เขียนเสร็จแล้ว ใช้เป็นแบบให้ข้อ 1)
  loadStats: async (baseUrl) => {
    const response = await fetch(`${baseUrl}/lesson01/stats`);
    set({ stats: await response.json() });
  },

  // ข้อ 1: ขอประกาศล่าสุดจาก server แล้วเก็บเป็น notice
  // แนวทาง: ทำแบบ loadStats ด้านบน แต่ใช้ path ของประกาศ (ดูหัวไฟล์ server.ts)
  load: async (baseUrl) => {
    const response = await fetch(`${baseUrl}/lesson01/notice`);
    set({ notice: await response.json() });
  },

  // ข้อ 2: ส่งประกาศใหม่ไปที่ server แล้วเก็บ (และคืน) คำตอบที่ได้
  // แนวทาง: fetch รับ option ที่สองเป็น { method, headers, body } ส่ง JSON แล้วบอก Content-Type
  post: async (baseUrl, text) => {
    const response = await fetch(`${baseUrl}/lesson01/notice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const notice: Notice = await response.json();
    set({ notice });
    return notice;
  },

  // ข้อ 3: polling = ถามประกาศซ้ำทุกๆ everyMs แล้วนับ asked/changed
  // แนวทาง: setInterval เก็บ timer ลง state, callback fetch GET notice เอง (ไม่ต้องเรียก load)
  //   แล้วเทียบ version กับ get().notice ว่าต่างไหม (ครั้งแรกที่ notice ยัง null ก็นับว่าเปลี่ยน)
  startPolling: (baseUrl, everyMs) => {
    get().stopPolling(); // หยุด timer เก่าก่อน กันถามซ้อนเมื่อเริ่มใหม่
    const timer = setInterval(async () => {
      const response = await fetch(`${baseUrl}/lesson01/notice`);
      const notice: Notice = await response.json();
      const changed = notice.version !== get().notice?.version;
      set((state) => ({
        notice,
        asked: state.asked + 1,
        changed: state.changed + (changed ? 1 : 0),
      }));
    }, everyMs);
    set({ timer });
  },

  // เขียนไว้ให้แล้ว: หยุด timer ที่ startPolling เก็บไว้ใน state
  stopPolling: () => {
    const { timer } = get();
    if (timer) clearInterval(timer);
    set({ timer: null });
  },
}));
