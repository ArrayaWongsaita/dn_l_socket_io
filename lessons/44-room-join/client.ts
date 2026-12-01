// ให้มาแล้ว: store, emitWithAck (บท 20–29) และ auth option (บท 41)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type JoinAck = { ok: boolean; room?: string };

type LessonState = {
  socket: Socket | null;
  me: string;
  connect: (url: string, name: string) => void;
  join: (room: string) => Promise<JoinAck>;
  rooms: () => Promise<string[]>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  me: '',

  connect: (url, name) => {
    get().socket?.disconnect();
    set({ socket: io(`${url}/lesson44`, { auth: { name }, reconnection: false }), me: name });
  },

  join: (room) => get().socket!.timeout(4000).emitWithAck('room:join', room),
  rooms: () => get().socket!.timeout(4000).emitWithAck('room:list'),
}));
