import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  id: string;
  count: number | null;
  connect: (url: string) => void;
  disconnect: () => void;
  ask: <T>(event: string) => Promise<T>;
  who: () => Promise<void>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  id: '',
  count: null,
  connect: (url) => {
    const socket = io(`${url}/lesson16`);
    set({ socket });
    socket.once('connect', () => set({ id: socket.id! }));
  },
  disconnect: () => {
    get().socket!.disconnect();
    set({ socket: null, id: '', count: null });
  },
  ask: (event) => get().socket!.emitWithAck(event),
  who: async () => set({ count: await get().ask<number>('who') }),
}));
