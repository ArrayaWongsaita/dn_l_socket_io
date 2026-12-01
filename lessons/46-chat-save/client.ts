// ให้มาแล้ว: store, emit, emitWithAck (บท 20–29) และ auth option (บท 40)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  me: string;
  connect: (url: string, name: string) => void;
  join: (room: string) => Promise<{ ok: boolean; room?: string }>;
  send: (room: string, text: string) => void;
  count: (room: string) => Promise<number>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  me: '',

  connect: (url, name) => {
    get().socket?.disconnect();
    set({ socket: io(`${url}/lesson45`, { auth: { name }, reconnection: false }), me: name });
  },

  join: (room) => get().socket!.timeout(4000).emitWithAck('room:join', room),
  send: (room, text) => { get().socket!.emit('chat:send', { room, text }); },
  count: (room) => get().socket!.timeout(4000).emitWithAck('chat:count', room),
}));
