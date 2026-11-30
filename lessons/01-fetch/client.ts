import { create } from 'zustand';

// บท 01: HTTP ถามหนึ่งครั้ง ตอบหนึ่งครั้ง (ฝั่ง client)
//
// ฝึก: fetch
//
// HTTP คือ "ถามหนึ่งครั้ง ตอบหนึ่งครั้ง": browser ส่ง request ไปหา server แล้วรอ response กลับมา
// fetch(url) ส่ง request แบบ GET และคืน Promise ของ response ส่วน response.json() อ่านตัว response ออกมาเป็น object
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 01 (page.tsx) จบในไฟล์เดียว
// - action loadGreeting: ขอคำทักทายจาก server (เขียนไว้ให้แล้ว เป็นตัวอย่าง)
// - action loadTime: ขอเวลาจาก server  ← ข้อ 1 เขียนที่นี่

type LessonState = {
  greeting: string; // คำทักทายล่าสุดที่ server ตอบมา
  time: string; // เวลาล่าสุดที่ server ตอบมา
  loadGreeting: (url: string) => Promise<void>;
  loadTime: (url: string) => Promise<void>;
};

export const useLesson = create<LessonState>((set) => ({
  greeting: '-',
  time: '-',

  loadGreeting: async (url) => {
    const response = await fetch(`${url}/lesson01/hello`);
    const data = await response.json();
    set({ greeting: data.message });
  },

  loadTime: async (url) => {
    // ข้อ 1: ขอเวลาจาก server แล้วเก็บลง state ชื่อ time
    // แนวทาง: ที่อยู่คือ url ต่อท้ายด้วย /lesson01/time (ดู server.ts) แล้วอ่าน JSON ที่ตอบมา ค่าที่ต้องการอยู่ในฟิลด์ time
    const response = await fetch(`${url}/lesson01/time`);
    const data = await response.json();
    set({ time: data.time });
  },
}));
