import { create } from 'zustand';

// บท 05: WebSocket ฝั่ง server: echo (ฝั่ง client: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// client ตัวนี้เหมือนบท 04: ต่อสาย เก็บข้อความที่ server ส่งกลับมา แล้วแสดงบนหน้าเว็บ
// บทนี้บทบาทสลับกัน: เราจะเขียน server ที่ตอบข้อความเอง

type LessonState = {
  socket: WebSocket | null; // สายที่ต่ออยู่ (null = ยังไม่เคยต่อ)
  status: string; // ข้อความบอกสถานะของสาย ไว้แสดงบนหน้าเว็บ
  messages: string[]; // ข้อความที่ server ส่งกลับมา (ใหม่สุดอยู่ท้าย)
  describe: () => void;
  connect: (url: string) => void;
  send: (text: string) => void;
  close: () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  status: 'ยังไม่ต่อ',
  messages: [],

  describe: () => {
    const text: Record<number, string> = { 0: 'กำลังต่อ (CONNECTING)', 1: 'เปิดอยู่ (OPEN)', 2: 'ปิด', 3: 'ปิด' };
    const socket = get().socket;
    set({ status: socket ? text[socket.readyState] : 'ยังไม่ต่อ' });
  },

  connect: (url) => {
    const socket = new WebSocket(url);
    set({ socket });
    socket.onopen = () => get().describe();
    socket.onmessage = (event) => set({ messages: [...get().messages, String(event.data)] });
  },

  send: (text) => get().socket?.send(text),

  close: () => get().socket?.close(),
}));
