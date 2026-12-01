import { create } from 'zustand';

// บท 06: ข้อความในสายเป็นแค่ string (ฝั่ง client)
//
// ฝึก: JSON.stringify, JSON.parse, ฟิลด์ type
//
// สาย WebSocket ส่งได้แค่ string ไม่ส่ง object ตรง ๆ
// ตอนส่งจึงแปลง object เป็น string ด้วย JSON.stringify (sendChat ให้มาแล้ว)
// ตอนรับได้ string มา ต้องแปลงกลับเป็น object ก่อนใช้
// ฟิลด์ type บอกว่าข้อความนี้เป็นชนิดไหน

type ChatMessage = { type: string; text: string };

type LessonState = {
  socket: WebSocket | null; // สายที่ต่ออยู่ (null = ยังไม่เคยต่อ)
  status: string; // ข้อความบอกสถานะของสาย ไว้แสดงบนหน้าเว็บ
  messages: ChatMessage[]; // ข้อความที่ server ส่งกลับมา (object ใหม่สุดอยู่ท้าย)
  describe: () => void;
  connect: (url: string) => void;
  sendChat: (text: string) => void;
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
    // ข้อ 1: แปลงข้อความที่ได้จาก server เป็น object แล้วต่อท้ายใน messages
    // แนวทาง: ข้อความที่ได้จาก onmessage เป็น string; แปลงกลับเป็น object ก่อนเก็บ
    socket.onmessage = (event) => set({ messages: [...get().messages, JSON.parse(event.data)] });
  },

  // ตัวอย่าง: JSON.stringify แปลง object เป็น string ก่อน send
  sendChat: (text) => get().socket?.send(JSON.stringify({ type: 'chat', text })),

  close: () => get().socket?.close(),
}));
