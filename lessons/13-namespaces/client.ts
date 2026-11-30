import { io, Manager, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';
import type { Channel, Headline } from './server.ts';

// บท 13: Namespaces (ฝั่ง client)
//
// ฝึก: new Manager, manager.socket('/namespace'), socket.io, สอง namespace บนสายเส้นเดียว
//
// client เป็นคนเลือก namespace เอง: ต่อท้าย url ด้วยชื่อช่อง เช่น API_URL + '/lesson13-news'
// หนึ่งแท็บต่อได้หลายช่อง แต่ไม่ต้องเปิดสายหลายเส้น: socket ของแต่ละ namespace
// ยืมสายเส้นเดียวกันได้
// ตัวที่ถือสายคือ Manager (io() สร้างให้เบื้องหลัง) ดูได้จาก socket.io
// socket สองตัวที่ได้ Manager ตัวเดียวกันจะใช้สายเส้นเดียวกัน
//
// ไฟล์นี้คือ zustand store ของหน้าเว็บบท 13 (page.tsx) จบในไฟล์เดียว
// - state: news, sports, drafts, status, inbox (หน้าเว็บอ่านค่าไปแสดง)
// - action start: สร้าง socket สองช่องบน Manager เดียว  ← ข้อ 3 เขียนที่นี่
// - action connect: ต่อทั้งสองช่อง / send: ส่ง headline (ตัวอย่าง) / setDraft: เก็บข้อความที่พิมพ์

type LessonState = {
  news: Socket | null; // ช่องข่าว /lesson13-news
  sports: Socket | null; // ช่องกีฬา /lesson13-sports (ข้อ 1-2 ฝั่ง server)
  drafts: Record<Channel, string>; // ข้อความที่พิมพ์ในแต่ละช่อง
  status: Record<Channel, string>; // ข้อความสถานะใต้ชื่อช่อง
  inbox: Record<Channel, Headline[]>; // ข่าวล่าสุดของแต่ละช่อง (เก็บ 6 อัน)
  start: (baseUrl: string) => () => void;
  connect: () => void;
  setDraft: (key: Channel, value: string) => void;
  send: (key: Channel) => boolean;
};

const initialState: Pick<LessonState, 'news' | 'sports' | 'drafts' | 'status' | 'inbox'> = {
  news: null,
  sports: null,
  drafts: { news: '', sports: '' },
  status: { news: 'ยังไม่ต่อ', sports: 'ยังไม่ต่อ' },
  inbox: { news: [], sports: [] },
};

export const useLesson = create<LessonState>((set, get) => ({
  ...initialState,

  // ข้อ 3: สร้าง socket ของสองช่อง '/lesson13-news' และ '/lesson13-sports' ที่ใช้สายเส้นเดียวกัน (ยังไม่ต่อ)
  //        เรียกซ้ำกี่ครั้งก็ต้องได้คู่ใหม่ที่แชร์สายกันเองทุกครั้ง (React Strict Mode เรียกตัวสร้างสองรอบ)
  // แนวทาง: สร้าง Manager ด้วย url (ไม่มีชื่อช่อง) หนึ่งตัวต่อการเรียก แล้วขอ socket ของแต่ละช่องจากมัน ปิด autoConnect ที่ Manager
  start: (baseUrl) => {
    // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
    todo(3);
    void Manager;
    const news = io(`${baseUrl}/lesson13-news`, { autoConnect: false, forceNew: true });
    const sports = io(`${baseUrl}/lesson13-sports`, { autoConnect: false, forceNew: true });
    set({ news, sports });

    // เขียนไว้ให้แล้ว: สถานะของแต่ละช่อง และข่าวที่เข้ามา
    const onHeadline = (headline: Headline) =>
      set((state) => ({
        inbox: {
          ...state.inbox,
          [headline.channel]: [headline, ...state.inbox[headline.channel]].slice(0, 6),
        },
      }));

    const watch = (key: Channel, socket: Socket) => {
      const show = () =>
        set((state) => ({
          status: {
            ...state.status,
            [key]: socket.connected ? `ต่อแล้ว (${socket.id?.slice(0, 6)})` : 'หลุด',
          },
        }));
      const failed = (error: Error) =>
        set((state) => ({
          status: { ...state.status, [key]: `ต่อไม่ได้: ${error.message}` },
        }));
      socket.on('connect', show);
      socket.on('disconnect', show);
      socket.on('connect_error', failed);
      socket.on('headline:new', onHeadline);
      return () => {
        socket.off('connect', show);
        socket.off('disconnect', show);
        socket.off('connect_error', failed);
        socket.off('headline:new', onHeadline);
      };
    };

    const stops = [watch('news', news), watch('sports', sports)];
    return () => {
      stops.forEach((stop) => stop());
      news.disconnect();
      sports.disconnect();
      set({ ...initialState });
    };
  },

  connect: () => {
    get().news?.connect();
    get().sports?.connect();
  },

  setDraft: (key, value) => {
    set((state) => ({ drafts: { ...state.drafts, [key]: value } }));
  },

  // ตัวอย่าง: ส่ง headline ของช่อง key แล้วล้างข้อความในช่อง (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
  send: (key) => {
    const socket = get()[key];
    if (!socket?.connected) return false;
    socket.emit('headline', { text: get().drafts[key] });
    set((state) => ({ drafts: { ...state.drafts, [key]: '' } }));
    return true;
  },
}));
