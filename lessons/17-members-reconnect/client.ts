// บท 17: สมาชิกในห้องและการกลับมา (ฝั่ง client)
// ฝึก: ฟัง connect ทุกครั้ง ขอเข้าห้องที่เลือกซ้ำ และถอดหูฟังตัวเดิม
// เมื่อสายหลุด server ลืมห้องของ socket แต่ store ยังจำห้องที่เลือกไว้
// ข้อ 3 อยู่ใน start: ขอเข้าห้องที่เลือก ณ ตอนที่ต่อติดอีกครั้ง
//
// state: socket, connected, rooms, room, members, messages
// start / connect: เตรียม socket กับหูฟัง แล้วเริ่มต่อ
// loadRooms / changeRoom / send: ขอรายชื่อห้อง เปลี่ยนห้อง และส่งข้อความ
// ตัวอย่าง: watchMembers เก็บรายชื่อของห้องที่เลือก แล้วคืนฟังก์ชันถอดหูฟัง

import { io, type ManagerOptions, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { ChatMessage, MembersUpdate, RoomName, SendReply } from './server.ts';

type ReconnectOptions = Partial<
  Pick<ManagerOptions, 'transports' | 'reconnectionDelay' | 'reconnectionDelayMax' | 'randomizationFactor'>
>;

type LessonState = {
  socket: Socket | null;
  connected: boolean;
  rooms: RoomName[];
  room: RoomName | null;
  members: string[] | null;
  messages: ChatMessage[];
  start: (url: string, token: string, options?: ReconnectOptions) => () => void;
  connect: () => void;
  loadRooms: () => Promise<string | null>;
  watchMembers: () => () => void;
  changeRoom: (next: RoomName | null) => Promise<string | null>;
  send: (text: string) => Promise<SendReply | null>;
};

const ACK_TIMEOUT_MS = 2000;
const initial = {
  socket: null,
  connected: false,
  rooms: [],
  room: null,
  members: null, // ยังไม่ได้รับรายชื่อ ส่วน [] คือได้รับรายชื่อที่ว่าง
  messages: [],
};

export const useLesson = create<LessonState>((set, get) => ({
  ...initial,

  start: (url, token, options) => {
    // check เท่านั้นที่ส่ง options เพื่อเลือกสายและกำหนดเวลาลองต่อใหม่
    const socket = io(url + '/lesson17', {
      ...options,
      auth: { token },
      autoConnect: false,
      forceNew: true,
    });
    set({ socket });

    const onConnect = () => set({ connected: true });
    const onDisconnect = () => set({ connected: false, members: null });
    const onMessage = (message: ChatMessage) => {
      if (message.room === get().room) {
        set(({ messages }) => ({ messages: [...messages.slice(-99), message] }));
      }
    };
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('chat:message', onMessage);
    const stopMembers = get().watchMembers();

    // ข้อ 3: ทุกครั้งที่ต่อติด ให้ขอเข้าห้องที่เลือกไว้ แล้วเตรียมฟังก์ชันถอดหูฟัง
    // แนวทาง: ฟัง connect ทุกครั้ง อ่านห้องในหูฟัง ข้ามเมื่อยังไม่มีห้อง
    //          รอ ack แบบมีเส้นตาย จับเมื่อหมดเวลา และถอดด้วยหูฟังตัวเดิม
    const rejoin = () => {
      const room = get().room;
      if (room) {
        void socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room }).catch(() => undefined);
      }
    };
    socket.on('connect', rejoin);
    const stopKeepingRoom = () => socket.off('connect', rejoin);

    return () => {
      stopKeepingRoom();
      stopMembers();
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('chat:message', onMessage);
      socket.close();
      set(initial);
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  loadRooms: async () => {
    const socket = get().socket;
    if (!socket?.connected) return null;
    try {
      const rooms: RoomName[] = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:list');
      set({ rooms });
      return null;
    } catch {
      return 'ขอรายชื่อห้องไม่ได้';
    }
  },

  watchMembers: () => {
    const socket = get().socket;
    if (!socket) return () => {};
    const show = ({ room, members }: MembersUpdate) => {
      if (room === get().room) set({ members });
    };
    socket.on('room:members', show);
    return () => socket.off('room:members', show);
  },

  changeRoom: async (next) => {
    const { socket, room, members } = get();
    if (!socket?.connected || (next === room && members !== null)) return null;

    try {
      // ส่งออกก่อนส่งเข้า แล้วรอทั้งสอง ack หลังบันทึกห้องที่เพิ่งเลือก
      const leaving = room && room !== next
        ? socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:leave', { room })
        : undefined;
      set({ room: next, members: null, messages: room === next ? get().messages : [] });
      const joining = next
        ? socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room: next })
        : undefined;
      await Promise.all([leaving, joining]);
      return null;
    } catch {
      return 'เปลี่ยนห้องไม่สำเร็จ ลองอีกครั้งเมื่อเชื่อมต่อแล้ว';
    }
  },

  send: async (text) => {
    const { socket, room, members } = get();
    const message = text.trim();
    if (!socket?.connected || !room || members === null || !message) return null;

    try {
      return await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('chat:send', { room, text: message });
    } catch {
      return { ok: false, error: 'ไม่เห็นคำตอบจาก server' };
    }
  },
}));
