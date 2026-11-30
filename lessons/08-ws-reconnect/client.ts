import { create } from 'zustand';

// บท 08: สายหลุดแล้วไม่กลับมาเอง (ฝั่ง client)
//
// ฝึก: onclose, ต่อใหม่ด้วยมือ
//
// พอสายปิดหรือหลุด onclose ถูกเรียกครั้งเดียวแล้วจบ
// WebSocket ไม่ต่อใหม่ให้เอง: ถ้าอยากให้ต่อใหม่ ต้องสั่ง connect(url) เอง
// ระหว่างรอต่อใหม่ status บอกได้ว่าสาย "หลุด" อยู่

type ChatMessage = { type: string; text: string; at: number };

type LessonState = {
  socket: WebSocket | null; // สายที่ต่ออยู่ (null = ยังไม่เคยต่อ)
  status: string; // 'ยังไม่ต่อ' | 'เปิดอยู่' | 'หลุด'
  attempts: number; // จำนวนครั้งที่ต่อใหม่หลังสายหลุด
  messages: ChatMessage[]; // ข้อความที่ server ส่งมา (ใหม่สุดอยู่ท้าย)
  connect: (url: string) => void;
  sendChat: (text: string) => void;
  close: () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  status: 'ยังไม่ต่อ',
  attempts: 0,
  messages: [],

  connect: (url) => {
    const socket = new WebSocket(url);
    set({ socket });
    socket.onopen = () => set({ status: 'เปิดอยู่' });
    socket.onmessage = (event) => set({ messages: [...get().messages, JSON.parse(event.data)] });
    // ข้อ 1: พอสายหลุด ให้ status เป็น 'หลุด' แล้วต่อใหม่ด้วยมือหลัง 300 ms พร้อมนับ attempts
    // แนวทาง: onclose ถูกเรียกเมื่อสายปิดหรือหลุด; สายไม่ต่อใหม่เอง ถ้าอยากให้ต่อใหม่ต้องสั่งเอง
    socket.onclose = () => {
      set({ status: 'หลุด', attempts: get().attempts + 1 });
      setTimeout(() => get().connect(url), 300);
    };
  },

  sendChat: (text) => get().socket?.send(JSON.stringify({ type: 'chat', text })),

  // ตัวอย่าง: onclose ถูกเรียกเมื่อเราปิดสายเอง (เขียนเสร็จแล้ว)
  close: () => {
    const socket = get().socket;
    if (!socket) return;
    socket.onclose = () => set({ status: 'ยังไม่ต่อ' });
    socket.close();
  },
}));
