import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  connect: (url: string) => void;
  join: (room: string) => void;
  leave: (room: string) => void;
  rooms: () => Promise<string[]>;
  say: (room: string, text: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,

  connect: (url) => set({ socket: io(`${url}/lesson37`, { reconnection: false }) }),
  join: (room) => { get().socket!.emit('join', room); },
  leave: (room) => { get().socket!.emit('leave', room); },
  rooms: () => get().socket!.timeout(4000).emitWithAck('rooms'),
  say: (room, text) => { get().socket!.emit('say', { room, text }); },
}));
