import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  connect: (url: string) => void;
  who: () => Promise<number>;
  shout: (text: string) => void;
  shoutOthers: (text: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,

  connect: (url) => set({ socket: io(`${url}/lesson35`, { reconnection: false }) }),
  who: () => get().socket!.timeout(4000).emitWithAck('who'),
  shout: (text) => { get().socket!.emit('shout', text); },
  shoutOthers: (text) => { get().socket!.emit('shout:others', text); },
}));
