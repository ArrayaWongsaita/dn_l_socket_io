import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  answer: string;
  connect: (url: string) => void;
  ask: (event: string, data: unknown) => Promise<unknown>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  answer: '',

  connect: (url) => {
    const socket = io(`${url}/lesson27`, { reconnection: false });
    set({ socket });
  },

  // ให้มาแล้ว: emitWithAck (บท 28) และ timeout (บท 29)
  ask: async (event, data) => {
    const socket = get().socket!;
    const reply: unknown = await socket.timeout(1000).emitWithAck(event, data).catch(() => undefined);
    if (get().socket === socket) {
      set({ answer: reply === undefined ? 'ยังไม่ได้คำตอบ' : String(reply) });
    }
    return reply;
  },
}));
