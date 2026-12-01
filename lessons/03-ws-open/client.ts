import { create } from 'zustand';
import { todo } from '../../kit/todo.ts';

// บท 03: WebSocket ต่อและรอให้สายเปิด (ฝั่ง client)
//
// ฝึก: new WebSocket, onopen
//
// WebSocket คือสายที่เปิดค้างไว้: ต่อครั้งเดียวแล้วส่งหากันได้ตลอด ไม่ต้องถามซ้ำแบบ polling
// new WebSocket(url) คืนมาทันทีทั้งที่สายยังไม่เปิด: readyState 0 (CONNECTING) แล้วค่อยเป็น 1 (OPEN)
// onopen คือจุดที่บอกว่า "สายเปิดแล้ว" เราจึงเริ่มส่งข้อความได้ตั้งแต่ตอนนั้น

type LessonState = {
  socket: WebSocket | null; // สายที่ต่ออยู่ (null = ยังไม่เคยต่อ)
  status: string; // ข้อความบอกสถานะของสาย ไว้แสดงบนหน้าเว็บ
  describe: () => void;
  connect: (url: string) => void;
  close: () => void;
};

export const useLesson = create<LessonState>((set, get) => ({
  socket: null,
  status: 'ยังไม่ต่อ',

  // ตัวอย่าง: อ่าน readyState ของ socket แล้วแปลเป็นข้อความ
  describe: () => {
    const text: Record<number, string> = { 0: 'กำลังต่อ (CONNECTING)', 1: 'เปิดอยู่ (OPEN)', 2: 'ปิด', 3: 'ปิด' };
    const socket = get().socket;
    set({ status: socket ? text[socket.readyState] : 'ยังไม่ต่อ' });
  },

  connect: (url) => {
    // ข้อ 1: เปิดสายไปที่ url แล้วรอให้สายเปิด
    // แนวทาง: new WebSocket รับที่อยู่แบบ ws:// ; ตั้ง onopen ให้ทำงานตอนสายเปิดแล้ว
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void url;
  },

  close: () => get().socket?.close(),
}));
