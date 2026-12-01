import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  reason: string;
  connect: (url: string) => void;
  leave: () => void;
  hello: () => Promise<string>;
  kick: () => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  connected: false,
  reason: '-',
  connect: (url) => {
    const socket = io(`${url}/lesson18`);
    set({ socket });
    socket.on('connect', () => set({ connected: true }));
    socket.on('disconnect', () => set({ connected: false }));
    socket.on('disconnect', (reason) => set({ reason }));
  },
  leave: () => get().socket?.disconnect(),
  hello: () => get().socket!.timeout(4000).emitWithAck('hello'),
  kick: () => get().socket!.emit('kick'),
}));
