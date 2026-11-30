// บท 20: เก็บ socket ไว้ข้าม render (ฝั่ง client)
// ฝึก: autoConnect และ socket.connect()
// เก็บ socket ใน store เพื่อใช้ตัวเดิมทุกครั้งที่หน้า render
// แยกตอนสร้าง socket ออกจากตอนเริ่มต่อ
// เริ่มต่อเมื่อเตรียมตัวฟัง event เสร็จแล้ว

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  status: 'ยังไม่ต่อ' | 'กำลังต่อ' | 'ต่อแล้ว';
  init: (url: string) => void;
  connect: () => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  status: 'ยังไม่ต่อ',

  // ตัวอย่าง: เริ่มต่อด้วย socket ที่เก็บไว้
  connect: () => {
    set({ status: 'กำลังต่อ' });
    get().socket?.connect();
  },

  init: (url) => {
    // ข้อ 1: สร้าง socket สำหรับ /lesson20 แล้วเก็บใน state โดยยังไม่เริ่มต่อ
    // แนวทาง: ดูตัวเลือกของ io() ที่บอกว่ายังไม่ต้องต่อตอนสร้าง
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void url;
    get().socket?.on('connect', () => set({ status: 'ต่อแล้ว' }));
  },
}));
