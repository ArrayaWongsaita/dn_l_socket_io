// บท 48: ประวัติรวมกับข้อความสด (ฝั่ง client)
// ฝึก: fetch ประวัติแล้วรวมเข้ากับ chat:message
// ให้มาแล้ว: fetch + response.json() (บท 01), store (บท 20), socket.on (บท 26) และ REST ประวัติ (บท 47)
// ประวัติมาจากใหม่ไปเก่า; ข้อความสดที่มาก่อนต้องอยู่ต่อท้าย ไม่ใช่ถูกแทนที่
// ตัวอย่าง: ฟัง chat:message แล้วต่อท้าย messages

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

export type Message = { from: string; text: string };

type LessonState = {
  socket: Socket | null;
  messages: Message[];
  connect: (url: string, name: string) => void;
  join: (room: string) => Promise<{ ok: boolean; room?: string }>;
  send: (room: string, text: string) => void;
  loadHistory: (url: string, room: string) => Promise<void>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  socket: null,
  messages: [],

  connect: (url, name) => {
    get().socket?.disconnect();
    const socket = io(`${url}/lesson48`, { auth: { name }, reconnection: false });
    // ตัวอย่าง: ข้อความสดต่อท้ายรายการ
    socket.on('chat:message', (message: Message) => set((s) => ({ messages: [...s.messages, message] })));
    set({ socket });
  },

  join: (room) => get().socket!.timeout(4000).emitWithAck('room:join', room),
  send: (room, text) => { get().socket!.emit('chat:send', { room, text }); },

  loadHistory: async (url, room) => {
    // ข้อ 1: ขอประวัติของห้องทาง GET แล้วรวมไว้หน้าข้อความสดที่มีอยู่
    // แนวทาง: ประวัติมาจากใหม่ไปเก่า; กลับลำดับแล้วต่อหน้าข้อความสดที่มีอยู่
    const response = await fetch(`${url}/lesson48/rooms/${room}/messages`);
    const history = (await response.json()) as Message[];
    set((s) => ({ messages: [...history.reverse(), ...s.messages] }));
  },
}));
