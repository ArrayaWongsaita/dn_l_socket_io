// บท 15: ห้องแชท (ฝั่ง client)
// ฝึก: รอ ack แบบมีเส้นตาย แล้วเปลี่ยนการหมดเวลาเป็นคำตอบที่หน้าเว็บแสดงได้
//
// หน้าแชทขอรายชื่อห้อง ขอเข้า ขอออก และส่งข้อความด้วยคำขอที่รอ ack (บท 09)
// ถ้า body ผิดกฎของ DTO จะได้ event 'exception' แต่ไม่มี ack (บท 10)
// ตัวอย่าง: listRooms ขอรายชื่อห้องแล้วเก็บคำตอบไว้ใน store (เขียนเสร็จแล้ว)
//
// state: socket, rooms (รายชื่อ), room (ห้องที่เลือก), messages, text (ข้อความที่พิมพ์)
// actions: start / connect เปิดสาย, listRooms / enterRoom เลือกห้อง, setText เก็บข้อความ
// ข้อ 3 เขียนใน sendMessage: ส่งข้อความ รอ ack แล้วจัดการเมื่อหมดเวลา

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { ChatMessage, JoinReply, RoomName, SendReply } from './server.ts';

export const ACK_TIMEOUT_MS = 2000;
export const NO_ANSWER = 'server ไม่ตอบภายใน 2 วินาที';

type LessonState = {
  socket: Socket | null;
  rooms: RoomName[];
  room: RoomName | null;
  messages: ChatMessage[];
  text: string;
  start: (url: string, token: string) => () => void;
  connect: () => void;
  listRooms: () => Promise<RoomName[]>;
  enterRoom: (next: RoomName) => Promise<JoinReply | { ok: false; error: string }>;
  setText: (text: string) => void;
  sendMessage: () => Promise<SendReply | undefined>;
};

const initialData = { socket: null, rooms: [], room: null, messages: [], text: '' };

export const useLesson = create<LessonState>((set, get) => ({
  ...initialData,

  start: (url, token) => {
    const socket = io(`${url}/lesson15`, { auth: { token }, autoConnect: false });
    const onConnect = () => set({ room: null }); // ต่อใหม่แล้วต้องขอเข้าห้องอีกครั้ง
    const onMessage = (message: ChatMessage) =>
      set((state) => ({ messages: [...state.messages, message].slice(-50) }));
    socket.on('connect', onConnect);
    socket.on('chat:message', onMessage);
    set({ ...initialData, socket });

    return () => {
      socket.off('connect', onConnect);
      socket.off('chat:message', onMessage);
      socket.close();
      set(initialData);
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  // ตัวอย่าง: ขอรายชื่อห้องหลังต่อติด แล้วเก็บ ack ให้หน้าเว็บแสดง
  listRooms: async () => {
    const rooms: RoomName[] = await get().socket!.timeout(ACK_TIMEOUT_MS).emitWithAck('room:list');
    set({ rooms });
    return rooms;
  },

  enterRoom: async (next) => {
    const { socket, room } = get();
    if (!socket?.connected) {
      return { ok: false, error: 'ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)' };
    }
    try {
      if (room) await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:leave', { room });
      const reply: JoinReply = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room: next });
      set({ room: reply.room });
      return reply;
    } catch {
      return { ok: false, error: `เข้าห้อง ${next} ไม่สำเร็จ (server ไม่ตอบ: ข้อ 1 ทำหรือยัง?)` };
    }
  },

  setText: (text) => set({ text }),

  sendMessage: async () => {
    const { socket, room, text } = get();
    if (!socket?.connected || !room) return;
    let reply: SendReply;

    // ข้อ 3: ส่ง chat:send พร้อมชื่อห้องและข้อความ เก็บ ack ของ server ไว้ใน reply
    //        ถ้าหมดเวลาให้ reply เป็นคำตอบที่ส่งไม่สำเร็จโดยใช้ข้อความ NO_ANSWER
    // แนวทาง: ตั้งเส้นตายแบบบท 09 แล้วจับการรอที่ล้มเหลวมาแปลงเป็นคำตอบ
    try {
      reply = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('chat:send', { room, text });
    } catch {
      reply = { ok: false, error: NO_ANSWER };
    }

    if (reply.ok) set({ text: '' });
    return reply;
  },
}));

// บท 16–17 ใช้คำสั่งห้องแชทกับ socket ของบทนั้นเอง
export function listRooms(socket: Socket): Promise<RoomName[]> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:list');
}

export function joinRoom(socket: Socket, room: RoomName): Promise<JoinReply> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room });
}

export function leaveRoom(socket: Socket, room: RoomName): Promise<JoinReply> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:leave', { room });
}
