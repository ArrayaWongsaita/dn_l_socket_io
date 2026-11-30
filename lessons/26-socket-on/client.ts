// บท 26: client ฟัง event ด้วย socket.on (ฝั่ง client)
// ฝึก: socket.on(event, handler)
// on ผูก function ไว้กับ event ที่จะฟัง
// เมื่อ event มาถึง function นั้นถูกเรียกพร้อมข้อมูลที่มากับ event
// ฟังให้เสร็จก่อนเริ่มต่อ จะไม่พลาด event ที่ server ส่งมาทันที

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  welcome: string;
  connect: (url: string) => void;
};

export const useLesson = create<LessonState>()((set) => ({
  socket: null,
  connected: false,
  welcome: '',

  connect: (url) => {
    const socket = io(`${url}/lesson26`, { autoConnect: false, reconnection: false });
    set({ socket });
    // ตัวอย่าง: ฟัง connect แล้วเก็บสถานะ
    socket.on('connect', () => set({ connected: true }));
    // ข้อ 1: ฟัง event welcome แล้วเก็บข้อความที่ได้ลง state welcome
    // แนวทาง: on รับชื่อ event กับ function ที่จะทำงานเมื่อ event มา; ข้อมูลมาเป็น argument
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void set;
    socket.connect();
  },
}));
