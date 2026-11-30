import { create } from 'zustand';
import type { ChatIn, ChatOut } from './server.ts';

// บท 03: ข้อจำกัดของ WebSocket ดิบ (ฝั่ง client)
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 03 (page.tsx) จบในไฟล์เดียว
// WebSocket ดิบไม่มีอะไรให้เลย: ต้องสร้างสายเอง แปลง JSON เอง และหลุดแล้วก็ไม่มีใครต่อใหม่ให้
// - state: status, socket, messages (หน้าเว็บอ่านค่าไปแสดง)
// - action connect / send / close: งานมือทั้งหมดเขียนตรง ๆ อยู่ข้างในนี้
//
// งานมือทั้ง 4 ที่ WebSocket ดิบทิ้งไว้ให้เราทำ อยู่ในคอมเมนต์ "งานมือ N" ข้างใน action แต่ละตัว

export type Status = 'connecting' | 'open' | 'closed';

type LessonState = {
  status: Status; // connecting -> open -> closed (หลุดแล้วจบ ไม่มี reconnect)
  socket: WebSocket | null; // สายที่เปิดอยู่ ใช้ส่ง ปิด และต่อใหม่
  messages: ChatOut[]; // ข้อความที่ JSON.parse แล้ว เก็บ 50 อันล่าสุด
  connect: (url: string) => void;
  send: (message: ChatIn) => void;
  close: () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  status: 'connecting',
  socket: null,
  messages: [],

  connect: (url) => {
    // งานมือ 1: ปิดสายเก่าและถอด handler เอง กันสถานะเก่ามาทับสายใหม่
    const old = get().socket;
    if (old) {
      old.onopen = null;
      old.onmessage = null;
      old.onclose = null;
      old.close();
    }

    const socket = new WebSocket(url);
    set({ socket, status: 'connecting' });
    socket.onopen = () => set({ status: 'open' });

    // งานมือ 2: ในสายเป็น string ล้วน ต้อง JSON.parse เองทุกครั้งที่ได้รับ
    socket.onmessage = (event) => {
      const message = JSON.parse(String(event.data)) as ChatOut;
      set((state) => ({ messages: [...state.messages, message].slice(-50) }));
    };

    // งานมือ 3: หลุดแล้ว onclose ถูกเรียกครั้งเดียวแล้วจบ ไม่มีใครต่อใหม่ให้
    // อยากต่อใหม่ต้องกด "ต่อใหม่" ในหน้า ซึ่งเรียก connect(url) อีกครั้ง
    socket.onclose = () => set({ status: 'closed' });
  },

  send: (message) => {
    const socket = get().socket;
    if (socket?.readyState !== WebSocket.OPEN) return;
    // งานมือ 4: WebSocket ส่งได้แต่ string จึงต้อง JSON.stringify เอง
    socket.send(JSON.stringify(message));
  },

  close: () => {
    const socket = get().socket;
    if (!socket) return;
    socket.onclose = null; // ปิดเอง ไม่ต้องรายงานว่าหลุด
    socket.close();
    set({ socket: null, status: 'closed' });
  },
}));
