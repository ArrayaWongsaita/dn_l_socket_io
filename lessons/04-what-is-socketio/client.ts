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
// ตัวอย่าง: ส่ง event 'hello' แล้วรอคำตอบที่ gateway return กลับมา (เขียนเสร็จแล้ว)
//   return socket.emitWithAck('hello');
// (emitWithAck = ส่ง event แล้วรอคำตอบ บท 07-09 จะลงลึกเรื่องการส่งและการตอบ)
export function sayHello(socket: Socket): Promise<string> {
  return socket.emitWithAck('hello');
}

// ข้อ 2: สร้าง socket ที่ต่อเข้า namespace lesson04 ของ server ที่ baseUrl แล้วคืน socket นั้น
// แนวทาง: io() จาก socket.io-client รับที่อยู่เต็ม: url ของ server ต่อท้ายด้วยชื่อ namespace (มี / นำหน้า ดูหัวไฟล์ server.ts)
export function connectLesson(baseUrl: string): Socket {
  // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
  todo(2);
  void baseUrl;
  return io({ autoConnect: false });
}

// ข้อ 3: รอจน socket ต่อติด แล้วคืน socket.id (รหัสที่ server ตั้งให้ socket นี้)
// แนวทาง: รอ event connect ของ socket ด้วย once ใน Promise ถ้าต่ออยู่แล้วอ่าน id ได้เลย ค่า id มีหลังต่อติด
export function waitForConnect(socket: Socket): Promise<string> {
  // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
  todo(3);
  void socket;
  return Promise.resolve('');
}

// ───────────────────────────────────────────────────────────────
// ส่วนล่างนี้ไม่ต้องแก้: zustand store ที่หน้าเว็บของบท (page.tsx) ใช้
// ค่าที่หน้าเว็บแสดงอยู่ใน state ส่วนคำสั่งของ socket อยู่ใน action ชื่อ connect และ ask
// connect เรียก connectLesson (ข้อ 2) กับ waitForConnect (ข้อ 3) ที่เขียนไว้ด้านบน
// ───────────────────────────────────────────────────────────────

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
    const socket = connectLesson(url);
    set({ socket });
    waitForConnect(socket).then((id) => set({ id }));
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
