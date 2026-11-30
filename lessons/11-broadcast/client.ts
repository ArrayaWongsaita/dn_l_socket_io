import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { Shout } from './server.ts';

// บท 11: ทุกคน / ทุกคนยกเว้นฉัน (ฝั่ง client)
//
// ฝึก: socket.on สอง event, socket.off(ชื่อ event, ตัวฟังตัวเดิม), socket.emit
//
// shout หนึ่งครั้งมาถึงแท็บได้สามทาง: 'shout:echo' (ถึงคนส่ง), 'shout:all' (ทุกคน),
// 'shout:others' (ทุกคนยกเว้นคนส่ง) ฝั่ง client ไม่รู้ว่า server ส่งหาใคร
// รู้แค่ชื่อ event ที่มาถึง จึงฟังแยกตามชื่อ
// เลิกฟังด้วย off(ชื่อ, ตัวฟังตัวเดิม): off(ชื่อ) เฉย ๆ ลบตัวฟังของคนอื่นที่ฟังชื่อเดียวกันไปด้วย
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 11 (page.tsx) จบในไฟล์เดียว
// - state: socket, myId, text, inbox (หน้าเว็บอ่านค่าไปแสดง)
// - action start: สร้าง socket, ฟัง connect กับ 'shout:echo' (ตัวอย่าง) แล้วคืนตัวเก็บกวาด
// - action connect / write / shout: เปิดสาย / พิมพ์ / ส่ง 'shout' พร้อม { text }
// - action receive: เก็บ shout ลงคอลัมน์ของมัน (คอลัมน์ละ 6 อันล่าสุด)
// - action listenShouts: ฟัง 'shout:all' กับ 'shout:others' แล้วคืนตัวเลิกฟัง ← ข้อ 3
//
// ตัวอย่าง: action start ฟัง 'shout:echo' แล้วเก็บลง inbox.echo (check พิมพ์ให้ดู)

export type Column = 'echo' | 'all' | 'others';

type LessonState = {
  socket: Socket | null; // สายของหน้านี้ สร้างใน start
  myId: string; // socket.id ของแท็บนี้ ใช้ติดป้าย "แท็บนี้"
  text: string; // ข้อความในช่องพิมพ์
  inbox: Record<Column, Shout[]>; // สามคอลัมน์ที่หน้าเว็บแสดง (คอลัมน์ละ 6 อันล่าสุด)
  start: (url: string) => () => void;
  connect: () => void;
  write: (value: string) => void;
  shout: () => boolean;
  receive: (column: Column, shout: Shout) => void;
  listenShouts: () => () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  myId: '',
  text: '',
  inbox: { echo: [], all: [], others: [] },

  start: (url) => {
    const socket = io(`${url}/lesson11`, { autoConnect: false });
    set({ socket });

    // ตัวอย่าง: จำ id ของแท็บนี้ไว้ติดป้าย "แท็บนี้" (เขียนไว้ให้แล้ว)
    const onConnect = () => set({ myId: socket.id ?? '' });
    socket.on('connect', onConnect);

    // ตัวอย่าง: ฟัง 'shout:echo' ที่ server ส่งถึงคนส่งคนเดียว แล้วเก็บลง inbox.echo
    const onEcho = (shout: Shout) => get().receive('echo', shout);
    socket.on('shout:echo', onEcho);

    return () => {
      socket.off('connect', onConnect);
      socket.off('shout:echo', onEcho);
      socket.disconnect();
      set({ socket: null, myId: '', text: '', inbox: { echo: [], all: [], others: [] } });
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  write: (value) => {
    set({ text: value });
  },

  shout: () => {
    const { socket, text } = get();
    if (!socket?.connected) return false;
    socket.emit('shout', { text });
    set({ text: '' });
    return true;
  },

  receive: (column, shout) =>
    set((state) => ({
      inbox: { ...state.inbox, [column]: [shout, ...state.inbox[column]].slice(0, 6) },
    })),

  listenShouts: () => {
    const socket = get().socket;
    if (!socket) return () => {};

    // ข้อ 3: ฟัง 'shout:all' เก็บลง inbox.all และ 'shout:others' เก็บลง inbox.others
    //        แล้วคืนฟังก์ชันที่ off ทั้งสองตัว
    //        (เฉพาะตัวฟังของข้อนี้ ตัวฟังอื่นของ event เดียวกันต้องยังอยู่)
    // แนวทาง: แบบตัวอย่างใน start แต่มีสองตัวฟัง ตั้งชื่อทั้งคู่ไว้ แล้วส่งให้ off ตัวต่อตัว
    const onAll = (shout: Shout) => get().receive('all', shout);
    const onOthers = (shout: Shout) => get().receive('others', shout);
    socket.on('shout:all', onAll);
    socket.on('shout:others', onOthers);
    return () => {
      socket.off('shout:all', onAll);
      socket.off('shout:others', onOthers);
    };
  },
}));
