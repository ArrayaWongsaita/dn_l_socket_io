import { create } from 'zustand';

// บท 04: WebSocket ส่งและรับข้อความ (ฝั่ง client)
//
// ฝึก: onmessage
//
// สายที่เปิดแล้วใช้ send(text) ส่งข้อความออกไปได้
// ข้อความที่ server ส่งกลับมาถึง onmessage: ตัวข้อความอยู่ใน event.data
// send และ close ให้มาแล้ว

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
    // ข้อ 1: เก็บทุกข้อความที่ server ส่งกลับมา ต่อท้ายใน messages
    // แนวทาง: onmessage ถูกเรียกทุกครั้งที่ server ส่งข้อความมา ข้อความอยู่ใน event.data
    socket.onmessage = (event) => set({ messages: [...get().messages, String(event.data)] });
  },

  // ตัวอย่าง: ส่งข้อความออกไปทางสาย
  send: (text) => get().socket?.send(text),

  close: () => get().socket?.close(),
}));
