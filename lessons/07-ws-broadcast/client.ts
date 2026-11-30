import { create } from 'zustand';

// บท 07: ส่งหาทุกคนด้วยการวนลูปเอง (ฝั่ง client: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// client ไม่ต้องแก้อะไร: ฟัง onmessage แล้ว JSON.parse ต่อท้าย messages เหมือนบท 06
// ไม่ว่าใครในห้องส่ง server ก็ส่งข้อความเดียวกันมาทุกสาย รวมสายที่ส่งด้วย

type ChatMessage = { type: string; text: string; at: number };

type LessonState = {
  socket: WebSocket | null; // สายที่ต่ออยู่ (null = ยังไม่เคยต่อ)
  status: string; // ข้อความบอกสถานะของสาย ไว้แสดงบนหน้าเว็บ
  messages: ChatMessage[]; // ข้อความที่ server ส่งมา (object ใหม่สุดอยู่ท้าย)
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
    socket.onmessage = (event) => set({ messages: [...get().messages, JSON.parse(event.data)] });
  },

  sendChat: (text) => get().socket?.send(JSON.stringify({ type: 'chat', text })),

  close: () => get().socket?.close(),
}));
