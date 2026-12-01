// บท 42: socket.data และ connect_error (ฝั่ง client)
// ฝึก: on('connect_error')
// สายที่ middleware ของ server ปฏิเสธไม่ได้ event connect แต่ได้ connect_error
// argument ของ connect_error คือ error ที่ server สร้าง พร้อมข้อความใน error.message
// ตัวอย่าง: ต่อด้วย token ผิด แล้วอ่านข้อความที่ server ส่งมา

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  error: string;
  openExample: (url: string) => Promise<string>;
  connect: (url: string, token: string, name: string) => void;
  ask: () => Promise<string>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  connected: false,
  error: '',

  // ตัวอย่าง: ต่อด้วย token 'wrong' แล้วอ่านข้อความจาก connect_error
  openExample: (url) =>
    new Promise((resolve) => {
      const socket = io(`${url}/lesson42`, { auth: { token: 'wrong', name: 'x' }, reconnection: false });
      socket.on('connect_error', (error) => {
        socket.close();
        resolve(error.message);
      });
    }),

  connect: (url, token, name) => {
    get().socket?.disconnect();
    const socket = io(`${url}/lesson42`, { auth: { token, name }, reconnection: false });
    socket.on('connect', () => set({ connected: true }));
    // ข้อ 1: เมื่อต่อไม่ผ่าน ให้เก็บข้อความที่ server ส่งมาไว้ที่ error
    // แนวทาง: connect_error ถูกเรียกเมื่อต่อไม่ผ่าน; error.message คือข้อความที่ server ส่งมา
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    set({ socket, connected: false, error: '' });
  },

  ask: () => get().socket!.timeout(4000).emitWithAck('whoami'),
}));
