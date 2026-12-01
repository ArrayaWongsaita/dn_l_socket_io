import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type Dm = { from: string; text: string };

type LessonState = {
  socket: Socket | null;
  myId: string;
  inbox: Dm[];
  connect: (url: string) => void;
  hello: () => void;
  dm: (to: string, text: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  myId: '',
  inbox: [],

  connect: (url) => {
    const socket = io(`${url}/lesson38`, { reconnection: false });
    socket.on('connect', () => set({ myId: socket.id ?? '' }));
    socket.on('dm', (message: Dm) => set((state) => ({ inbox: [...state.inbox, message] })));
    set({ socket });
  },
  hello: () => { get().socket!.emit('hello'); },
  dm: (to, text) => { get().socket!.emit('dm', { to, text }); },
}));
