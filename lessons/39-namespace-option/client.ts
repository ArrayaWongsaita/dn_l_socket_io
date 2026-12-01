import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

export type Channel = 'news' | 'sports';

type LessonState = {
  socket: Socket | null;
  connect: (url: string, channel: Channel) => void;
  ask: () => Promise<string>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,

  connect: (url, channel) => {
    const path = channel === 'sports' ? '/lesson39/sports' : '/lesson39';
    get().socket?.disconnect();
    set({ socket: io(url + path, { reconnection: false }) });
  },
  ask: () => get().socket!.timeout(4000).emitWithAck('who'),
}));
