// บท 23: client ส่ง event หา server (ฝั่ง client)
// ฝึก: socket.emit(event, data)
// emit ส่ง event ไปให้ server หนึ่งครั้งแล้วไปต่อทันที ไม่รอคำตอบ
// ชื่อ event ต้องตรงกับ @SubscribeMessage ฝั่ง server
// ข้อมูลที่จะส่งใส่เป็น argument ถัดจากชื่อ event

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  notes: string[];
  connect: (url: string) => void;
  load: () => Promise<void>;
  send: (text: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  notes: [],

  connect: (url) => {
    const socket = io(`${url}/lesson23`, { reconnection: false });
    set({ socket });
    // ตัวอย่าง: เมื่อต่อติด ส่งโน้ตบอก server หนึ่งใบ
    socket.once('connect', () => socket.emit('note:send', 'ต่อแล้ว'));
  },

  // ให้มาแล้ว: ถามรายการโน้ตทั้งกอง (emitWithAck บท 28)
  load: async () => set({ notes: await get().socket!.emitWithAck('note:list') }),

  send: (text) => {
    // ข้อ 1: ส่ง text ไปเก็บที่ server ด้วย event note:send
    // แนวทาง: emit รับชื่อ event ก่อน แล้วตามด้วยข้อมูลที่จะส่ง
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void text;
  },
}));
