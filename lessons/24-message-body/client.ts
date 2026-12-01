import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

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
    const socket = io(`${url}/lesson24`, { reconnection: false });
    set({ socket });
    // เมื่อต่อติด ส่งโน้ตบอก server หนึ่งใบ
    socket.once('connect', () => socket.emit('note:send', 'ต่อแล้ว'));
  },

  // ให้มาแล้ว: ถามรายการโน้ตทั้งกอง (emitWithAck บท 28)
  load: async () => set({ notes: await get().socket!.emitWithAck('note:list') }),

  send: (text) => {
    get().socket?.emit('note:send', text);
  },
}));
