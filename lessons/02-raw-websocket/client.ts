import { todo } from '../../kit/todo.ts';

// บท 02: WebSocket ดิบ (ฝั่ง client)
//
// ฝึก: new WebSocket, event open, event message, send, close
//
// WebSocket เริ่มจาก HTTP request หนึ่งครั้งที่ขอ "Upgrade: websocket" server ตอบ 101 Switching Protocols
// แล้วสายนั้นก็ไม่ปิด: ทั้งสองฝั่งส่งข้อความหากันได้ตลอดเวลา ไม่ต้องถามใหม่ทุกครั้งแบบ polling ในบท 01
// ฝั่ง client ใช้ WebSocket ที่มีมาในตัว browser (และใน Node 22 ขึ้นไป): สร้าง ฟัง event แล้ว send
//
// ตัวอย่าง: เปิดสาย แล้วรอจนต่อติด (ฟังก์ชันนี้เขียนเสร็จแล้ว ใช้เป็นแบบให้ข้อ 1-3)
//   const socket = new WebSocket(url);
//   socket.addEventListener('open', () => resolve(socket));
export function openSocket(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.addEventListener('open', () => resolve(socket));
    socket.addEventListener('error', () => reject(new Error(`ต่อ ${url} ไม่ได้`)));
  });
}

// ข้อ 1: ฟังทุกข้อความที่ server ส่งมา แล้วเรียก onText(ข้อความ) ทุกครั้ง
//   คืนฟังก์ชัน stop() ที่เรียกแล้วเลิกฟัง (หลังจากนั้น onText ไม่ถูกเรียกอีก)
// แนวทาง: event ชื่อ message มาทุกครั้งที่มีข้อความ ตัวข้อความอยู่ใน event.data และเลิกฟังด้วย removeEventListener ด้วยฟังก์ชันตัวเดิม
export function listen(socket: WebSocket, onText: (text: string) => void): () => void {
  // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
  todo(1);
  void socket;
  void onText;
  return () => {};
}

// ข้อ 2: ส่ง text ไปหา server แล้วรอข้อความถัดไปที่ server ตอบกลับมา คืนค่าเป็นข้อความนั้น
// แนวทาง: socket.send ส่งข้อความ แล้วฟัง message แค่ครั้งเดียว (addEventListener รับ option { once: true })
export function sendAndWait(socket: WebSocket, text: string): Promise<string> {
  // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
  todo(2);
  void socket;
  void text;
  return Promise.resolve('');
}

// ข้อ 3: ปิดสายแบบปกติ (code 1000) พร้อมบอกเหตุผล reason ให้ server รู้ แล้วรอจนปิดเสร็จจริง คืนค่าเป็น event.code
// แนวทาง: socket.close รับ code และ reason ได้ แต่แค่ "ขอปิด" (readyState เป็น CLOSING) สายปิดเสร็จเมื่อ event close มา
export function closeSocket(socket: WebSocket, reason: string): Promise<number> {
  // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
  todo(3);
  void socket;
  void reason;
  return Promise.resolve(0);
}
