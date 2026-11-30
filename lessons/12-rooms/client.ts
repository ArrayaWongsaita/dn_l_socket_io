import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { RoomName, RoomsReply, Said, SayReply } from './server.ts';

// บท 12: Rooms (ฝั่ง client)
//
// ฝึก: socket.emitWithAck('room:join', { room }) แล้วอ่าน ack, เก็บ rooms ลง state
//
// ฝั่ง client ไม่มีคำสั่ง join: socket ของ browser เข้าห้องเองไม่ได้
// และมองไม่เห็นว่าตัวเองอยู่ห้องไหน
// ทำได้แค่ขอ server ด้วย event (บท 07) แล้วรอคำตอบเป็น ack (บท 09) ว่าตอนนี้อยู่ห้องไหนบ้าง
// รายชื่อที่ได้มีห้องที่ชื่อเป็น id ของ socket เองปนมาด้วยเสมอ (server ใส่ให้ทุก socket)
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 12 (page.tsx) จบในไฟล์เดียว
// - state: socket, myId, rooms, said (หน้าเว็บอ่านค่าไปแสดง)
// - action start: สร้าง socket ของ namespace lesson12 แล้วติดหูฟัง (คืน cleanup ให้ React)
// - action join: ขอเข้าห้องแล้วเก็บ rooms จาก ack  ← ข้อ 3 เขียนที่นี่
// - action leave / mine / say: คำสั่งที่เหลือของหน้า (เขียนไว้ให้แล้ว)
//
// ตัวอย่าง: action mine ถาม server ว่าอยู่ห้องไหนบ้าง (เขียนเสร็จแล้ว)

type LessonState = {
  socket: Socket | null;
  myId: string; // socket.id หลังต่อติด ใช้แสดงว่าใครเป็นใคร
  rooms: string[]; // ห้องจาก ack ล่าสุด ตัดห้องที่ชื่อเป็น id ของตัวเองออกแล้ว
  said: Said[]; // ข้อความ room:said ล่าสุด 8 อัน ใหม่สุดอยู่ต้น
  start: (url: string) => () => void;
  connect: () => void;
  join: (room: RoomName) => Promise<RoomsReply>;
  leave: (room: RoomName) => Promise<RoomsReply>;
  mine: () => Promise<string[]>;
  say: (room: RoomName, text: string) => Promise<SayReply>;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  myId: '',
  rooms: [],
  said: [],

  start: (url) => {
    const socket = io(`${url}/lesson12`, { autoConnect: false });
    set({ socket });

    const onConnect = () => set({ myId: socket.id!, rooms: [] });
    const onSaid = (message: Said) =>
      set((state) => ({ said: [message, ...state.said].slice(0, 8) }));
    socket.on('connect', onConnect);
    socket.on('room:said', onSaid);

    return () => {
      socket.off('connect', onConnect);
      socket.off('room:said', onSaid);
      socket.disconnect();
      set({ socket: null, myId: '', rooms: [], said: [] });
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  join: async (room) => {
    // ข้อ 3: ขอเข้าห้อง room ทาง event 'room:join' ส่ง { room } แล้วรอ ack
    //        ถ้าได้ { rooms } ให้เก็บลง state rooms เฉพาะห้อง
    //        ที่ไม่ใช่ห้องที่ชื่อเป็น id ของ socket นี้ แล้วคืน { rooms } ที่ตัดแล้ว
    //        ถ้าได้ { error } ให้คืนตามที่ได้ (rooms เดิมยังอยู่)
    // แนวทาง: ถามแบบรอคำตอบของบท 09 แล้วตัดห้องที่เป็นของตัวเองออกก่อนเก็บลง state
    const reply: RoomsReply = await get().socket!.emitWithAck('room:join', { room });
    if ('error' in reply) return reply;
    const rooms = reply.rooms.filter((name) => name !== get().myId);
    set({ rooms });
    return { rooms };
  },

  leave: async (room) => {
    const reply: RoomsReply = await get().socket!.emitWithAck('room:leave', { room });
    if ('rooms' in reply) set({ rooms: reply.rooms.filter((name) => name !== get().myId) });
    return reply;
  },

  mine: () => get().socket!.emitWithAck('room:mine'),

  say: (room, text) => get().socket!.emitWithAck('room:say', { room, text }),
}));
