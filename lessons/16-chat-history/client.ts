// บท 16: ประวัติข้อความ (ฝั่ง client)
// ฝึก: fetch แบบ GET พร้อม query string และตรวจสถานะ HTTP ก่อนอ่าน JSON
// เข้าห้องทาง socket ก่อน แล้วขอข้อความเก่าทาง REST
// ข้อความสดอาจมาระหว่างรอประวัติ ใช้ id จากฐานข้อมูลตัดข้อความซ้ำ
// ไฟล์นี้คือ zustand store ของหน้าแชท ข้อ 3 เขียนใน action fetchHistory
// state: socket, rooms (รายชื่อห้อง), room (ห้องปัจจุบัน), messages (ข้อความที่เก็บแล้ว)
// actions: start/connect เปิดการเชื่อมต่อ, fetchRooms/fetchHistory อ่านทาง REST
//          enter เข้าห้องแล้วรวมประวัติกับข้อความสด, send ส่งข้อความแล้วรอ ack
// ตัวอย่าง: fetchRooms ขอรายชื่อห้องจาก GET /lesson16/rooms แล้วเก็บลง state

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { ACK_TIMEOUT_MS, NO_ANSWER } from '../15-chat-rooms/client.ts';
import type { JoinReply } from '../15-chat-rooms/server.ts';
import type { ChatMessage, RoomName, SavedMessage, SendReply } from './server.ts';

export const HISTORY_LIMIT = 50;

type EnterResult = { ok: true; count: number } | { ok: false; error?: string };

type LessonState = {
  socket: Socket | null;
  rooms: RoomName[];
  room: RoomName | null;
  messages: SavedMessage[];
  start: (baseUrl: string, token: string) => () => void;
  connect: () => void;
  fetchRooms: (baseUrl: string) => Promise<RoomName[]>;
  fetchHistory: (baseUrl: string, room: string, limit?: number) => Promise<SavedMessage[]>;
  enter: (baseUrl: string, next: RoomName) => Promise<EnterResult>;
  send: (text: string) => Promise<SendReply | null>;
};

const initialState = { socket: null, rooms: [], room: null, messages: [] };

export const useLesson = create<LessonState>((set, get) => ({
  ...initialState,

  start: (baseUrl, token) => {
    const socket = io(`${baseUrl}/lesson16`, { auth: { token }, autoConnect: false });
    const onConnect = () => set({ room: null });
    const onMessage = (message: ChatMessage | SavedMessage) => {
      if (!('id' in message)) return; // ข้อความของระบบดูได้ใน log
      set(({ messages }) => ({
        messages: [...messages.filter((old) => old.id !== message.id), message]
          .sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id - b.id)
          .slice(-100),
      }));
    };
    socket.on('connect', onConnect);
    socket.on('chat:message', onMessage);
    set({ socket });

    return () => {
      socket.off('connect', onConnect);
      socket.off('chat:message', onMessage);
      socket.close();
      set(initialState);
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  // ตัวอย่าง: รายชื่อห้องมาจากตาราง Room
  fetchRooms: async (baseUrl) => {
    const response = await fetch(`${baseUrl}/lesson16/rooms`);
    const rooms: RoomName[] = await response.json();
    if (!Array.isArray(rooms)) throw new Error('ไม่ได้รายชื่อห้องจาก server');
    set({ rooms });
    return rooms;
  },

  // ข้อ 3: ขอประวัติห้องจาก GET /lesson16/rooms/<room>/messages?limit=<limit> แล้วคืนรายการข้อความ
  //        ถ้า server ตอบไม่สำเร็จ ให้ throw Error ที่บอกสถานะ HTTP
  // แนวทาง: ดูตัวอย่าง fetchRooms แล้วใส่ชื่อห้องใน path กับจำนวนใน query string
  //          ตรวจว่าคำขอสำเร็จก่อนอ่าน JSON
  fetchHistory: async (baseUrl, room, limit = HISTORY_LIMIT) => {
    const response = await fetch(`${baseUrl}/lesson16/rooms/${room}/messages?limit=${limit}`);
    if (!response.ok) throw new Error(`โหลดประวัติไม่ได้ (${response.status})`);
    return response.json();
  },

  enter: async (baseUrl, next) => {
    const { socket, room } = get();
    if (!socket?.connected) return { ok: false };

    try {
      if (room) await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:leave', { room });
      set({ messages: [] });
      const reply: JoinReply = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room: next });
      set({ room: reply.room });
      const history = await get().fetchHistory(baseUrl, next);

      // อ่านข้อความสดหลัง await ให้ตัวที่มาทาง socket ทับ id ที่ซ้ำกับประวัติ
      const byId = new Map<number, SavedMessage>();
      for (const message of [...history, ...get().messages]) byId.set(message.id, message);
      const messages = [...byId.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id - b.id);
      set({ messages });
      return { ok: true, count: history.length };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  },

  send: async (text) => {
    const { socket, room } = get();
    if (!socket?.connected || !room) return null;

    try {
      return await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('chat:send', { room, text });
    } catch {
      return { ok: false, error: NO_ANSWER };
    }
  },
}));
