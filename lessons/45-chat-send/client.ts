// ให้มาแล้ว: store, emit, emitWithAck (บท 20–29) และ auth option (บท 41)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  me: string;
  connect: (url: string, name: string) => void;
  who: () => Promise<string>;
  join: (room: string) => Promise<{ ok: boolean; room?: string }>;
  send: (room: string, text: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  me: '',

  connect: (url, name) => {
    get().socket?.disconnect();
    set({ socket: io(`${url}/lesson45`, { auth: { name }, reconnection: false }), me: name });
  },

  who: () => get().socket!.timeout(4000).emitWithAck('who'),
  join: (room) => get().socket!.timeout(4000).emitWithAck('room:join', room),
  send: (room, text) => { get().socket!.emit('chat:send', { room, text }); },
}));
