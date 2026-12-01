// บท 50: กลับมาเข้าห้องเดิมหลัง reconnect (ฝั่ง client)
// ฝึก: rejoin เมื่อ connect อีกครั้ง
// ให้มาแล้ว: store (บท 20), emit (บท 23), socket.on (บท 26), room:join (บท 43)
// event connect มาทุกครั้งที่ต่อติด รวมครั้งที่ต่อใหม่หลังสายหลุด
// หลัง reconnect socket ไม่ได้อยู่ห้องเดิม ต้องเข้าห้องเองอีกรอบ
// ตัวอย่าง: join เข้าห้องด้วย room:join แล้วจำห้องไว้ใน room

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  me: string;
  room: string;
  connect: (url: string, name: string) => void;
  join: (room: string) => Promise<{ ok: boolean; room?: string }>;
  rooms: () => Promise<string[]>;
  send: (room: string, text: string) => void;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  me: '',
  room: '',

  connect: (url, name) => {
    get().socket?.disconnect();
    const socket = io(`${url}/lesson50`, { auth: { name }, reconnectionDelay: 50 });
    set({ socket, me: name, room: '' });
    // ข้อ 1: ทุกครั้งที่ต่อติด (รวมหลัง reconnect) ให้เข้าห้อง room เดิมอีกครั้ง ถ้าเคยเข้าห้องไว้
    // แนวทาง: event connect มาทุกครั้งที่ต่อติด รวมครั้งที่ต่อใหม่ ลองฟังด้วย on แล้วเข้าห้องเดิมอีกรอบ
    socket.on('connect', () => {
      if (get().room) socket.emit('room:join', get().room);
    });
  },

  join: async (room) => {
    const ack = await get().socket!.timeout(4000).emitWithAck('room:join', room);
    set({ room });
    return ack;
  },
  rooms: () => get().socket!.timeout(4000).emitWithAck('room:list'),
  send: (room, text) => { get().socket!.emit('chat:send', { room, text }); },
}));
