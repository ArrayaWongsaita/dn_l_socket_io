// บท 40: ต่อหลายช่องในสายเดียว (ฝั่ง client)
// ฝึก: io() สองครั้งกับ url เดียวกัน คนละ namespace
// หนึ่งหน้าต่อได้หลาย namespace พร้อมกัน
// socket ที่ชี้ server เดียวกันใช้ Manager ร่วมกัน (สายเดียว)
// ดูได้ด้วย news.io === sports.io

import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';

export type Channel = 'news' | 'sports';

type LessonState = {
  news: Socket | null;
  sports: Socket | null;
  connectBoth: (url: string) => void;
  who: (channel: Channel) => Promise<string>;
};

export const useLesson = create<LessonState>()((set, get) => ({
  news: null,
  sports: null,

  // ตัวอย่าง: เปิดช่อง news ที่ url
  connectBoth: (url) => {
    const news = io(`${url}/lesson40`, { reconnection: false });
    set({ news });
    // ข้อ 1: เปิดช่อง sports จาก url เดียวกัน แล้วเก็บ socket ไว้ใน state sports
    // แนวทาง: ที่อยู่ต่างกันที่ชื่อ namespace ท้าย url; เรียก io() อีกครั้งกับ url เดิม
    const sports = io(`${url}/lesson40/sports`, { reconnection: false });
    set({ sports });
  },

  who: (channel) => get()[channel]!.timeout(4000).emitWithAck('who'),
}));
