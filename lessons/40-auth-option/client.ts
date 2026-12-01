// บท 40: ส่งชื่อไปกับ handshake (ฝั่ง client)
// ฝึก: auth option ของ io()
// io() รับ option เป็น argument ตัวที่สอง
// auth คือ option ที่ส่งข้อมูลไปกับ handshake ตอนต่อ
// server อ่านได้ที่ socket.handshake.auth (บทนี้ให้มาแล้ว)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  openExample: (url: string) => Socket;
  connect: (url: string, name: string) => void;
  ask: () => Promise<string>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,

  // ตัวอย่าง: ส่งชื่อ 'x' ไปกับ handshake
  openExample: (url) => io(`${url}/lesson40`, { auth: { name: 'x' }, reconnection: false }),

  connect: (url, name) => {
    get().socket?.disconnect();
    // ข้อ 1: ส่ง name ไปกับ handshake ตอนต่อ
    // แนวทาง: io รับ option ตัวที่สอง; ชื่อ option ที่ส่งข้อมูลไปกับ handshake คือ auth
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    set({ socket: io(`${url}/lesson40`, { reconnection: false }) });
    void name;
  },

  ask: () => get().socket!.timeout(4000).emitWithAck('whoami'),
}));
