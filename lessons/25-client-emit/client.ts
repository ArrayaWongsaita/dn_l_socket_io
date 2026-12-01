import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  connect: (url: string) => void;
};

export const useLesson = create<LessonState>()((set) => ({
  socket: null,
  connect: (url) => set({ socket: io(`${url}/lesson25`, { reconnection: false }) }),
}));
