// บท 05: เชื่อมต่อ ตัดการเชื่อมต่อ และ reconnect (ฝั่ง client)
//
// ฝึก: ฟัง event ของ socket และ Manager ของ Socket.IO
// socket แจ้ง connect ทุกครั้งที่ต่อติด และส่ง reason มากับ disconnect ตอนหลุด
// ถ้า client หรือ server ตั้งใจตัดสาย ต้องเรียก connect() เอง
// ถ้าสายขาด เช่น server ล่ม Manager จะลองต่อใหม่ให้เอง
//
// ไฟล์นี้คือ Zustand store ของหน้าเว็บบท 05
// - state: socket, reports (8 บรรทัดล่าสุด), status (คำตอบล่าสุดจาก server)
// - prepare: สร้าง socket และติด listener (ข้อ 3 และ 4) แล้วคืนฟังก์ชันเก็บกวาด
// - connect, disconnect, kick: ต่อสาย ตัดสายเอง หรือให้ server ตัด
// - dispose: ตัดสาย เก็บกวาด listener แล้วคืนค่าเริ่มต้น
// ตัวอย่าง: askStatus ถามว่า server เห็นใครต่ออยู่ แล้วเก็บคำตอบลง status

import { io, type ManagerOptions, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { Status } from './server.ts';

type ReconnectOptions = Partial<
  Pick<ManagerOptions, 'transports' | 'reconnectionDelay' | 'reconnectionDelayMax' | 'randomizationFactor'>
>;

type LessonState = {
  socket: Socket | null;
  reports: string[];
  status: Status | null;
  prepare: (url: string, options?: ReconnectOptions) => () => void;
  connect: () => void;
  disconnect: () => void;
  kick: () => void;
  askStatus: () => Promise<'ok' | 'offline' | 'no-ack'>;
  dispose: () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  reports: [],
  status: null,

  prepare: (url, options) => {
    // check เท่านั้นที่ส่ง options เพื่อกำหนดสายและเวลาลองต่อใหม่
    const socket = io(`${url}/lesson05`, { ...options, autoConnect: false, forceNew: true });
    const report = (line: string) => set(({ reports }) => ({ reports: [line, ...reports].slice(0, 8) }));

    // ข้อ 3: ตอนต่อติดให้ report ว่า "connect <id>" ตอนหลุดให้ report ว่า "disconnect <reason>"
    // แนวทาง: ฟังสอง event ของ socket ด้วย on อ่าน id ตอนต่อติด ส่วน reason มาเป็นค่าแรกตอนหลุด
    socket.on('connect', () => report(`connect ${socket.id}`));
    socket.on('disconnect', (reason) => report(`disconnect ${reason}`));

    // ข้อ 4: ให้ report ว่า "reconnect_attempt <ครั้งที่>" ตอนลอง และ "reconnect <ครั้งที่>" ตอนต่อได้
    // แนวทาง: ฟังสอง event ที่ Manager ของ socket ตัวเลขครั้งที่ลองมาเป็นค่าแรก
    socket.io.on('reconnect_attempt', (attempt) => report(`reconnect_attempt ${attempt}`));
    socket.io.on('reconnect', (attempt) => report(`reconnect ${attempt}`));

    set({ socket });
    return get().dispose;
  },

  connect: () => {
    get().socket?.connect();
  },

  disconnect: () => {
    get().socket?.disconnect();
  },

  kick: () => {
    get().socket?.emit('kick-me');
  },

  askStatus: async () => {
    const { socket } = get();
    if (!socket?.connected) return 'offline';
    try {
      const status = await socket.timeout(2000).emitWithAck('status');
      set({ status });
      return 'ok';
    } catch {
      return 'no-ack';
    }
  },

  dispose: () => {
    const { socket } = get();
    socket?.disconnect();
    socket?.removeAllListeners();
    socket?.io.removeAllListeners();
    set({ socket: null, reports: [], status: null });
  },
}));
