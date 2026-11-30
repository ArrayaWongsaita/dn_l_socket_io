// บท 07: Client ส่งหา Server (ฝั่ง client)
// ฝึก: socket.emit(ชื่อ event, ข้อมูล)
//
// ไฟล์นี้คือ Zustand store ของหน้าเว็บบท 07
// state: socket, text, board, lastTypingSent (เวลาที่ส่งว่ากำลังพิมพ์), error
// action prepare / connect: สร้าง socket ให้หน้าเว็บติด log ก่อนเริ่มต่อ
// action loadNotes: อ่านบอร์ดด้วย GET เพื่อดูผลที่ server เก็บไว้
// action clearNotes: ส่งคำสั่งล้างโน้ต (ตัวอย่าง) / typing: ส่งสัญญาณว่ากำลังพิมพ์
// action sendNote: ส่งโน้ตพร้อมข้อมูล (เขียนตรงข้อ 3)
//
// ชื่อ event ต้องตรงกับ @SubscribeMessage ฝั่ง server
// ส่ง object ได้เลย ไม่ต้องเรียก JSON.stringify เอง
// emit ส่งแล้วไปต่อทันที ใช้ GET ทีหลังเพื่อดูผล

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';
import type { NoteBoard } from './server.ts';

type LessonState = {
  socket: Socket | null;
  text: string;
  board: NoteBoard | null;
  lastTypingSent: number;
  error: string;
  prepare: (baseUrl: string) => () => void;
  connect: () => void;
  loadNotes: (baseUrl: string) => Promise<void>;
  clearNotes: () => void;
  typing: (value: string) => void;
  sendNote: () => boolean;
};

const initialState = { socket: null, text: '', board: null, lastTypingSent: 0, error: '' };

export const useLesson = create<LessonState>((set, get) => ({
  ...initialState,

  prepare: (baseUrl) => {
    set({ socket: io(`${baseUrl}/lesson07`, { autoConnect: false }) });
    return () => {
      get().socket?.disconnect();
      set(initialState);
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  loadNotes: async (baseUrl) => {
    try {
      const response = await fetch(`${baseUrl}/lesson07/notes`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const board: NoteBoard = await response.json();
      set({ board, error: '' });
    } catch {
      set({ error: 'GET /lesson07/notes ไม่สำเร็จ (รัน pnpm dev หรือยัง?)' });
    }
  },

  // ตัวอย่าง: ส่ง event ล้างโน้ตแบบไม่มีข้อมูล แล้วกด GET เพื่อดูผล
  clearNotes: () => {
    const socket = get().socket;
    if (socket?.connected) socket.emit('note:clear');
  },

  typing: (value) => {
    set({ text: value });
    const { socket, lastTypingSent } = get();
    const now = Date.now();
    // บอก server ว่ากำลังพิมพ์ ไม่เกินทุก 2 วินาที
    if (socket?.connected && now - lastTypingSent > 2000) {
      set({ lastTypingSent: now });
      socket.emit('note:typing');
    }
  },

  sendNote: () => {
    const { socket, text } = get();
    if (!socket?.connected) return false;

    // ข้อ 3: ส่งโน้ต text ทาง event 'note:send' โดยห่อเป็น object ที่มี field text
    // แนวทาง: ใช้ socket.emit แบบตัวอย่าง แต่เพิ่มข้อมูลเป็นตัวที่สอง
    // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
    todo(3);
    void text;

    set({ text: '' });
    return true;
  },
}));
