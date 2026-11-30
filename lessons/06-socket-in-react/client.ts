// บท 06: Socket ใน React (ฝั่ง client)
// ฝึก: สร้าง socket แบบยังไม่ต่อ ติดและถอด listener แล้วคืน cleanup ให้ React
// React เรียก setup → cleanup → setup อีกรอบตอนเปิด Strict Mode ในโหมด dev
// state: socket (สายของหน้านี้), connected (สถานะ), welcomes (ข้อความต้อนรับที่ได้รับ)
// start: สร้าง socket ติด listener และคืน cleanup  ← เขียนข้อ 1–3 ที่นี่
// connect: เปิดสายหลัง log เริ่มฟัง event
// ตัวอย่าง: askOnline ถาม server ว่าตอนนี้มีสายต่ออยู่กี่สาย (เขียนไว้ให้แล้ว)

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  welcomes: string[];
  start: (baseUrl: string) => () => void;
  connect: () => void;
  askOnline: () => Promise<number>;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  connected: false,
  welcomes: [],

  start: (baseUrl) => {
    // ข้อ 1: สร้าง socket ของ namespace lesson06 แบบยังไม่ต่อเอง แล้วเก็บลง state
    // แนวทาง: ดู option ตัวที่สองของ io() ที่ปิดการต่อเอง แล้วเก็บไว้ใน state ชื่อ socket
    set({ socket: io(`${baseUrl}/lesson06`, { autoConnect: false }) });

    const socket = get().socket;
    if (!socket) return () => {};

    const onConnect = () => set({ connected: true });
    const onDisconnect = () => set({ connected: false });
    const onWelcome = (message: string) =>
      set((state) => ({ welcomes: [...state.welcomes, message] }));

    // ข้อ 2: ติด listener ของ connect, disconnect และ welcome
    // แนวทาง: ใช้ on กับชื่อ event และ callback ที่เตรียมไว้ด้านบน
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('welcome', onWelcome);

    return () => {
      // ข้อ 3: ถอด listener ทั้งสามตัว แล้วตัดสาย
      // แนวทาง: ส่งชื่อ event และ callback ตัวเดิมให้ off เพื่อให้ listener ของ log ยังอยู่
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('welcome', onWelcome);
      socket.disconnect();

      set({ socket: null, connected: false, welcomes: [] });
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  askOnline: () => get().socket!.emitWithAck('online'),
}));
