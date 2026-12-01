// บท 42: ด่านตรวจตอนต่อ: server.use (ฝั่ง client)
// ให้มาแล้ว: ส่ง token ไปกับ handshake ด้วย auth และฟัง connect_error
// middleware ของ server ตรวจ token ก่อนสายจะต่อเสร็จ
// สายที่ผ่านได้ event connect; สายที่ไม่ผ่านได้ connect_error พร้อมข้อความจาก server

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  error: string;
  connect: (url: string, token: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  connected: false,
  error: '',

  connect: (url, token) => {
    get().socket?.disconnect();
    const socket = io(`${url}/lesson42`, { auth: { token }, reconnection: false });
    socket.on('connect', () => set({ connected: true }));
    socket.on('connect_error', (error: Error) => set({ error: error.message }));
    set({ socket, connected: false, error: '' });
  },
}));
