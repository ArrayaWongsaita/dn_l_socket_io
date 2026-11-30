// บท 14: ระบุตัวตนตอน handshake (ฝั่ง client)
// ฝึกส่ง token กับ auth ตอนต่อ แล้วดูผลจาก connect หรือ connect_error
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 14
// state: socket คือสายที่จะใช้, outcome คือผลการต่อ, feed คือข้อความที่ได้รับ
// action: start เตรียมสาย (ข้อ 3), connect เริ่มต่อ, sendSay ส่งข้อความ
// ตัวอย่าง: whoAmI ถาม server ด้วย ack แล้วเก็บว่าผู้ใช้คนนี้เป็นใคร

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';
import type { Said, User } from './server.ts';

type Outcome = { user: User | null } | { problem: string };

type LessonState = {
  socket: Socket | null;
  outcome: Outcome | null;
  feed: Said[];
  start: (url: string, token: string) => () => void;
  connect: () => void;
  whoAmI: () => Promise<Outcome>;
  sendSay: (text: string, from?: string) => 'sent' | 'disconnected' | 'unknown-user';
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  outcome: null,
  feed: [],

  start: (url, token) => {
    // ข้อ 3: สร้าง socket สำหรับ lesson14 พร้อม token แล้วรอให้หน้าเว็บสั่งต่อ
    // แนวทาง: แนบ token กับข้อมูลยืนยันตัวตนของ Socket.IO ตอนสร้างสาย แล้วปิดการเริ่มต่ออัตโนมัติ
    // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
    todo(3);
    void io;
    void url;
    void token;
    const socket = null as Socket | null;
    set({ outcome: { problem: 'ข้อ 3 ยังไม่ทำ' } });

    socket?.on('said', (said: Said) => set((state) => ({ feed: [said, ...state.feed].slice(0, 8) })));
    socket?.once('connect', () => { void get().whoAmI(); });
    socket?.once('connect_error', (error) => {
      socket.close();
      set({ outcome: { problem: error.message } });
    });
    set({ socket });

    return () => {
      socket?.close();
      set({ socket: null, outcome: null, feed: [] });
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  // ตัวอย่าง: ขอ ack ของ whoami แล้วเก็บผลที่ server ตอบกลับมา
  whoAmI: () => {
    const socket = get().socket;
    if (!socket?.connected) return Promise.resolve({ problem: 'ยังไม่ได้ต่อ server' });

    return new Promise((resolve) => {
      socket.timeout(2000).emit('whoami', (error: Error | null, reply: { user: User | null }) => {
        const outcome = error ? { problem: error.message } : { user: reply.user };
        set({ outcome });
        resolve(outcome);
      });
    });
  },

  sendSay: (text, from) => {
    const { socket, outcome } = get();
    if (!socket?.connected) return 'disconnected';
    if (!outcome || !('user' in outcome) || !outcome.user) return 'unknown-user';
    socket.emit('say', { text, from });
    return 'sent';
  },
}));

// จำลองการได้ token จากการล็อกอิน บทต่อไปเรียกใช้ฟังก์ชันนี้ด้วย
export function tokenFor(name: string): string {
  return 'token-' + name.toLowerCase();
}
