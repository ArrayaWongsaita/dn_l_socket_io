// ให้มาแล้ว: store, emit, emitWithAck (บท 20–29), auth option (บท 40) และ room:join (บท 43)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  me: string;
  connect: (url: string, name: string) => void;
  join: (room: string) => Promise<{ ok: boolean; room?: string }>;
  members: (room: string) => Promise<string[]>;
  count: () => Promise<number>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  me: '',

  connect: (url, name) => {
    get().socket?.disconnect();
    set({ socket: io(`${url}/lesson48`, { auth: { name }, reconnection: false }), me: name });
  },

  join: (room) => get().socket!.timeout(4000).emitWithAck('room:join', room),
  members: (room) => get().socket!.timeout(4000).emitWithAck('room:members', room),
  count: () => get().socket!.timeout(4000).emitWithAck('room:count'),
}));
