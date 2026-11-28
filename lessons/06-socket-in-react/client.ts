import { io, type Socket } from 'socket.io-client';

// บท 06: Socket ใน React (ฝั่ง client)
//
// ฝึก: io() กับ option autoConnect, socket.on / socket.off, socket.connect / socket.disconnect, cleanup
//
// component ของ React ถูกเรียกใหม่ทุกครั้งที่ render จึงห้ามเรียก io() ตรงๆ ในตัว component
// hook useLessonSocket (use-lesson-socket.ts) สร้าง socket ครั้งเดียว แล้วใน useEffect เรียก startSocket ของไฟล์นี้
// startSocket ติด listener ก่อน แล้วค่อยสั่งต่อ และคืน cleanup ที่ถอด listener (off) และตัดสาย (disconnect)
// ตอน dev React Strict Mode จะ mount → cleanup → mount อีกรอบ: cleanup ไม่ครบ listener จะซ้อน และข้อความขึ้นซ้ำ
//
// ตัวอย่าง: ถาม server ว่าตอนนี้มีสายต่ออยู่กี่สาย (เขียนเสร็จแล้ว)
//   return socket.emitWithAck('online');
export function askOnline(socket: Socket): Promise<number> {
  return socket.emitWithAck('online');
}

// ฟังก์ชันที่หน้าเว็บอยากให้ถูกเรียก เมื่อ event แต่ละชื่อมาถึง
export type LessonHandlers = {
  onConnect: () => void;
  onDisconnect: (reason: string) => void;
  onWelcome: (message: string) => void;
};

// ข้อ 1: สร้าง socket ของ namespace lesson06 ที่ baseUrl โดยยังไม่ให้มันเริ่มต่อเอง แล้วคืน socket นั้น
// แนวทาง: io() รับ option เป็นตัวที่สอง มี option ที่ปิดการต่อเองตอนสร้าง (socket จะรอจนมีคนเรียก socket.connect())
export function createLessonSocket(baseUrl: string): Socket {
  return io(`${baseUrl}/lesson06`, { autoConnect: false });
}

// ข้อ 2: ติด handlers เข้ากับ event 'connect', 'disconnect' และ 'welcome' แล้วคืนฟังก์ชัน detach ที่ถอดทั้งสามออก
// แนวทาง: socket.on(ชื่อ, ฟังก์ชัน) ติด listener ส่วน socket.off ถอด: ส่งทั้งชื่อ event และฟังก์ชันตัวเดียวกับที่ติดไว้
export function attach(socket: Socket, handlers: LessonHandlers): () => void {
  socket.on('connect', handlers.onConnect);
  socket.on('disconnect', handlers.onDisconnect);
  socket.on('welcome', handlers.onWelcome);
  return () => {
    socket.off('connect', handlers.onConnect);
    socket.off('disconnect', handlers.onDisconnect);
    socket.off('welcome', handlers.onWelcome);
  };
}

// ข้อ 3: เริ่มใช้ socket แบบที่ useEffect ต้องการ: ติด handlers ก่อน แล้วสั่งต่อ และคืน cleanup ที่เก็บกวาดทุกอย่างที่ทำไว้
// แนวทาง: ใช้ attach จากข้อ 2 แล้วสั่งต่อ; cleanup ต้องย้อนทั้งสองอย่าง (React เรียกมันตอน unmount และตอน Strict Mode ลอง mount ซ้ำ)
export function startSocket(socket: Socket, handlers: LessonHandlers): () => void {
  const detach = attach(socket, handlers);
  socket.connect();
  return () => {
    detach();
    socket.disconnect();
  };
}
