import { create } from 'zustand';

// บท 02: WebSocket ดิบ (ฝั่ง client)
//
// ฝึก: new WebSocket, event open/message/error/close, send, close
//
// WebSocket เริ่มจาก HTTP request หนึ่งครั้งที่ขอ "Upgrade: websocket" แล้ว server ตอบ 101
// หลังจากนั้นสายไม่ปิด: สองฝั่งส่งข้อความหากันได้ตลอด ไม่ต้องถามใหม่ทุกครั้งแบบ polling
// ฝั่ง client ใช้ WebSocket ที่มีในตัว browser (และใน Node 22 ขึ้นไป): สร้าง ฟัง event แล้ว send
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 02 (page.tsx) จบในไฟล์เดียว
// - state: socket, readyState, messages (หน้าเว็บอ่านค่าไปแสดง)
// - action connect: เปิดสายแล้วฟัง event ของมัน  ← ข้อ 1 เก็บข้อความที่ได้ที่นี่
// - action send: ส่งข้อความแล้วรอคำตอบ  ← ข้อ 2
// - action disconnect: ปิดสายแล้วรอจนปิดจริง  ← ข้อ 3

type LessonState = {
  socket: WebSocket | null;
  readyState: number; // 0 CONNECTING, 1 OPEN, 2 CLOSING, 3 CLOSED (เริ่มที่ 3)
  messages: string[]; // ทุกข้อความที่ server ส่งมา ใหม่สุดอยู่ท้าย
  connect: (url: string) => void;
  send: (text: string) => Promise<string>;
  disconnect: (reason: string) => Promise<void>;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  readyState: WebSocket.CLOSED,
  messages: [],

  connect: (url) => {
    // ส่วนนี้เขียนไว้ให้แล้ว: เปิดสาย แล้วให้ readyState ใน store ตาม event ของ socket
    get().socket?.close(); // ต่อใหม่ = ปิดสายเดิมก่อน
    const socket = new WebSocket(url);
    set({ socket, readyState: socket.readyState, messages: [] });
    socket.addEventListener('open', () => set({ readyState: socket.readyState }));
    socket.addEventListener('error', () => set({ readyState: socket.readyState }));
    socket.addEventListener('close', () => set({ readyState: socket.readyState }));

    // ข้อ 1: เก็บทุกข้อความที่ server ส่งมา ต่อท้าย messages (ไม่ใช่แค่ข้อความแรก)
    // แนวทาง: ฟัง event ชื่อ message (มาทุกครั้งที่มีข้อความ) ข้อความอยู่ใน event.data
    //   เก็บโดยแทน messages ด้วย array ใหม่ที่ต่อของเดิม (ห้าม push ใส่ array เดิม)
    socket.addEventListener('message', (event) => {
      set((state) => ({ messages: [...state.messages, String(event.data)] }));
    });
  },

  send: (text) =>
    new Promise<string>((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve('');

      // ข้อ 2: ส่ง text แล้วคืนข้อความแรกที่ server ตอบกลับมา (echo ของข้อความนี้)
      // แนวทาง: ติด listener ของ message ก่อนเรียก socket.send และฟังครั้งเดียวด้วย option once
      socket.addEventListener('message', (event) => resolve(String(event.data)), { once: true });
      socket.send(text);
    }),

  disconnect: (reason) =>
    new Promise<void>((resolve) => {
      const socket = get().socket;
      if (!socket) return resolve();

      // ข้อ 3: ปิดสายแบบปกติ (code 1000) พร้อมบอก reason แล้วรอจนปิดเสร็จจริง
      // แนวทาง: socket.close รับ code กับ reason ได้ แต่แค่ "ขอปิด" (readyState 2)
      //   สายปิดเสร็จเมื่อ event close มา และ readyState ตอนนั้นคือ 3
      socket.addEventListener('close', () => {
        set({ readyState: socket.readyState });
        resolve();
      }, { once: true });
      socket.close(1000, reason);
    }),
}));
