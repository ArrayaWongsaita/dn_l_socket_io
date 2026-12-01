// ให้มาแล้ว: store, emitWithAck (บท 20–29), auth option (บท 41) และ room:join (บท 44)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  me: string;
  left: string[];
  connect: (url: string, name: string) => void;
  join: (room: string) => Promise<{ ok: boolean; room?: string }>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  me: '',
  left: [],

  connect: (url, name) => {
    get().socket?.disconnect();
    const socket = io(`${url}/lesson50`, { auth: { name }, reconnection: false });
    socket.on('chat:left', (who: string) => set((state) => ({ left: [...state.left, who] })));
    set({ socket, me: name, left: [] });
  },

  join: (room) => get().socket!.timeout(4000).emitWithAck('room:join', room),
}));
