import { io, Manager, type Socket } from 'socket.io-client';
import { todo } from '../../kit/todo.ts';
import type { Headline } from './server.ts';

// บท 13: Namespaces (ฝั่ง client)
//
// ฝึก: io(url + '/namespace'), Manager, manager.socket('/namespace'), socket.io
//
// client เป็นคนเลือก namespace เอง: ต่อท้าย url ด้วยชื่อช่อง เช่น API_URL + '/lesson13-news'
// หนึ่งแท็บต่อได้หลายช่อง แต่ไม่ต้องเปิดสายหลายเส้น: socket ของแต่ละ namespace ยืมสายเส้นเดียวกันได้
// ตัวที่ถือสายคือ Manager (io() สร้างให้เบื้องหลัง) ดูได้จาก socket.io: socket สองตัวที่ได้ Manager ตัวเดียวกัน ใช้สายเดียวกัน
//
// ตัวอย่าง: ต่อช่องข่าวด้วย io() ตรงๆ (เขียนเสร็จแล้ว) แล้วส่งข่าวด้วย postHeadline
export function openNews(url: string): Socket {
  return io(url + '/lesson13-news', { autoConnect: false });
}

// ส่ง 'headline' { text } ไปหา server แบบบท 07 (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
export function postHeadline(socket: Socket, text: string): void {
  socket.emit('headline', { text });
}

// ฟัง 'headline:new' แล้วคืนฟังก์ชันเลิกฟัง แบบบท 11 (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
export function listenHeadlines(socket: Socket, onHeadline: (headline: Headline) => void): () => void {
  const onNew = (headline: Headline) => onHeadline(headline);
  socket.on('headline:new', onNew);
  return () => {
    socket.off('headline:new', onNew);
  };
}

// ข้อ 3: สร้าง socket ของสองช่อง '/lesson13-news' และ '/lesson13-sports' ที่ใช้สายเส้นเดียวกัน (ยังไม่ต่อ: ไม่ connect เอง)
//        เรียกซ้ำกี่ครั้งก็ต้องได้คู่ใหม่ที่แชร์สายกันเองทุกครั้ง (React Strict Mode เรียกตัวสร้างสองรอบ)
// แนวทาง: สร้าง Manager ด้วย url (ไม่มีชื่อช่อง) หนึ่งตัวต่อการเรียก แล้วขอ socket ของแต่ละช่องจากมัน ปิด autoConnect ที่ Manager
export function openChannels(url: string): { news: Socket; sports: Socket } {
  // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
  todo(3);
  void Manager;
  return { news: io(url + '/lesson13-news', { autoConnect: false, forceNew: true }), sports: io(url + '/lesson13-sports', { autoConnect: false, forceNew: true }) };
}
