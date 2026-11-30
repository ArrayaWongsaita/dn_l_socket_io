import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

// บท 04: Socket.IO คืออะไร (ฝั่ง client)
//
// ฝึก: io() จาก socket.io-client, ที่อยู่ของ namespace, event 'connect'
//
// Socket.IO คุยกันเป็น "event ที่มีชื่อ" แทนข้อความดิบของ WebSocket ในบท 03
// io(ที่อยู่) สร้าง socket และเริ่มต่อเองทันที โดยต่อด้วย HTTP long-polling ก่อน แล้วค่อย upgrade เป็น WebSocket
// ที่อยู่ของ socket = url ของ server + ชื่อ namespace เช่น http://localhost:3001/lesson04
// new WebSocket() ธรรมดาคุยกับ server ของ Socket.IO ไม่ได้ ต้องใช้ client ของ Socket.IO เท่านั้น
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 04 (page.tsx) จบในไฟล์เดียว
// - state: socket, id, transports, reply (หน้าเว็บอ่านค่าไปแสดง)
// - action connect: ต่อ server  ← ข้อ 2 กับข้อ 3 เขียนที่นี่
// - action ask: ส่ง event แล้วรอคำตอบด้วย emitWithAck (เขียนไว้ให้แล้ว บท 07-09 จะลงลึก)

type LessonState = {
  socket: Socket | null;
  id: string; // socket.id ที่ server ตั้งให้ ว่างจนกว่าจะต่อติด
  transports: string[]; // สายที่ใช้ตามลำดับ: ['polling'] แล้วเพิ่ม 'websocket' หลัง upgrade
  reply: string; // คำตอบล่าสุดที่ server ส่งกลับมา
  connect: (url: string) => void;
  ask: (event: string) => Promise<void>;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  id: '',
  transports: [],
  reply: '-',

  connect: (url) => {
    // ข้อ 2: สร้าง socket ที่ต่อเข้า namespace lesson04 ของ server ที่ url แล้วเก็บลง state
    // แนวทาง: io() รับที่อยู่เต็ม: url ของ server ต่อท้ายด้วยชื่อ namespace (มี / นำหน้า ดูหัวไฟล์ server.ts)
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    const socket = io({ autoConnect: false });
    set({ socket });

    // ข้อ 3: พอต่อติด ให้เก็บ socket.id ลง state ชื่อ id
    // แนวทาง: ฟัง event connect ของ socket ด้วย once แล้วเรียก set({ id: ... }) ค่า id มีหลังต่อติดเท่านั้น
    // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
    todo(3);

    // ส่วนนี้เขียนไว้ให้แล้ว: จดชื่อสายที่ใช้ลง state
    const addTransport = (name: string) =>
      set((state) => ({ transports: [...state.transports, name] }));
    socket.io.on('open', () => {
      addTransport(socket.io.engine.transport.name);
      socket.io.engine.once('upgrade', (transport) => addTransport(transport.name));
    });
  },

  ask: async (event) => {
    set({ reply: 'รอคำตอบ…' });
    set({ reply: await get().socket!.emitWithAck(event) });
  },
}));
