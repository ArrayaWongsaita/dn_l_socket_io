// บท 10: ข้อมูลผิดและ error (ฝั่ง client)
//
// ฝึก: ฟัง event 'exception' คู่กับ ack ของ emitWithAck แล้วถอดตัวฟังเมื่อได้ผล
//
// คำขอที่ข้อมูลผิดกฎจะไม่ได้ ack: Nest ส่ง event 'exception' มาแทน
// หน้าตา { status: 'error', message, cause } และ cause.pattern บอกชื่อ event ต้นทาง
// addNote จึงต้องฟังสองทาง: ack = สำเร็จ, exception ของ note:add = ผิด แล้วเลิกฟังเมื่อได้คำตอบแรก
// ตัวอย่าง: likeNote ฟังทางเดียว (ack) ถ้า id ผิดกฎจะรอจนหมดเวลา
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 10 (page.tsx) จบในไฟล์เดียว
// - state: socket, text, notes, lastError (หน้าเว็บอ่านค่าไปแสดง)
// - actions: start/connect, setText, loadNotes, likeNote, addNote (ข้อ 3), sendWrong

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import type { Note } from './server.ts';

// สิ่งที่ server ส่งมาทาง event 'exception'
export type WsError = { status: 'error'; message: string; cause?: { pattern: string; data?: unknown } };
// ผลของการเพิ่มโน้ต: สำเร็จได้โน้ต ไม่สำเร็จได้ข้อความจาก server
export type AddResult = { ok: true; note: Note } | { ok: false; message: string };
export const ADD_TIMEOUT_MS = 1000;

type LessonState = {
  socket: Socket | null;
  text: string;
  notes: Note[];
  lastError: WsError | null;
  start: (url: string) => () => void;
  connect: () => void;
  setText: (text: string) => void;
  loadNotes: () => Promise<void>;
  likeNote: (id: unknown) => Promise<Note | null | undefined>;
  addNote: (text: string) => Promise<AddResult | undefined>;
  sendWrong: () => Promise<boolean>;
};

const initialData = { socket: null, text: '', notes: [], lastError: null };

export const useLesson = create<LessonState>((set, get) => ({
  ...initialData,

  start: (url) => {
    const socket = io(`${url}/lesson10`, { autoConnect: false });
    const onException = (error: WsError) => set({ lastError: error });
    socket.on('exception', onException);
    set({ ...initialData, socket });
    return () => {
      socket.off('exception', onException);
      socket.disconnect();
      set(initialData);
    };
  },

  connect: () => {
    get().socket?.connect();
  },

  setText: (text) => set({ text }),

  loadNotes: async () => {
    const socket = get().socket;
    if (!socket?.connected) return;
    const notes: Note[] = await socket.timeout(2000).emitWithAck('note:list');
    set({ notes });
  },

  // ตัวอย่าง: id ถูกกฎแต่ไม่พบก็ยังได้ ack เป็น { note: null }
  likeNote: async (id) => {
    const socket = get().socket;
    if (!socket?.connected) return;
    const reply: { note: Note | null } = await socket.timeout(1000).emitWithAck('note:like', { id });
    return reply.note;
  },

  addNote: async (text) => {
    const socket = get().socket;
    if (!socket?.connected) return;

    // ข้อ 3: ส่ง note:add พร้อม { text } แล้วคืน AddResult จาก ack, exception ของ note:add หรือหมดเวลา
    // แนวทาง: ฟัง exception ก่อนส่ง ดูชื่อ event กับข้อมูลต้นทาง แล้วถอดตัวฟังเดิมออกใน finally
    let result: AddResult | undefined;
    const onException = (error: WsError) => {
      const data = error.cause?.data as { text?: unknown } | undefined;
      if (result || error.cause?.pattern !== 'note:add' || (data && data.text !== text)) return;
      result = { ok: false, message: error.message };
    };
    socket.on('exception', onException);
    try {
      result = await socket
        .timeout(ADD_TIMEOUT_MS)
        .emitWithAck('note:add', { text })
        .then((note: Note): AddResult => result ?? { ok: true, note })
        .catch((error: Error): AddResult => result ?? { ok: false, message: error.message });
    } finally {
      socket.off('exception', onException);
    }

    if (result?.ok) set({ text: '', lastError: null });
    return result;
  },

  // ปุ่มนี้ส่งข้อมูลผิดได้เลย แม้ยังไม่ได้ทำข้อ 3
  sendWrong: async () => {
    const socket = get().socket;
    if (!socket?.connected) return false;
    await socket.timeout(ADD_TIMEOUT_MS).emitWithAck('note:add', { text: 42 }).catch(() => {});
    return true;
  },
}));
