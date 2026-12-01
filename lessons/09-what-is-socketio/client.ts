import { create } from 'zustand';

// บท 09: Socket.IO คืออะไร (ฝั่ง client)
// ฝึก: fetch ไปที่ /socket.io/
// Socket.IO ทำงานบน Engine.IO ซึ่งรับส่งข้อมูลผ่าน HTTP polling หรือ WebSocket
// ค่าเริ่มต้นของ client คือส่ง HTTP request แบบ polling ก่อน
// คำตอบที่ขึ้นต้นด้วย 0{"sid":...} คือ open packet ที่บอก session id
// upgrades: ["websocket"] บอกว่าเปลี่ยนไปใช้ WebSocket ได้

type LessonState = {
  handshake: string;
  unknown: string;
  peekUnknown: (url: string) => Promise<void>;
  peek: (url: string) => Promise<void>;
};

export const useLesson = create<LessonState>((set) => ({
  handshake: '-',
  unknown: '-',

  // ตัวอย่าง: ถามด้วย sid ที่ server ไม่รู้จัก
  peekUnknown: async (url) => {
    const response = await fetch(`${url}/socket.io/?EIO=4&transport=polling&sid=nope`);
    set({ unknown: await response.text() });
  },

  peek: async (url) => {
    // ข้อ 1: ถาม server ตอนเริ่มต้น แล้วเก็บข้อความที่ได้ใน handshake
    // แนวทาง: ดู peekUnknown: ที่อยู่เดียวกัน แต่ตอนเริ่มยังไม่มี sid ให้ใส่
    const response = await fetch(`${url}/socket.io/?EIO=4&transport=polling`);
    set({ handshake: await response.text() });
  },
}));
