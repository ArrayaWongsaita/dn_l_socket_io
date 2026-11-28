import type { Socket } from 'socket.io-client';
import { todo } from '../../kit/todo.ts';
import type { NoteBoard } from './server.ts';

// บท 07: Client ส่งหา Server (ฝั่ง client)
//
// ฝึก: socket.emit(ชื่อ event, ข้อมูล)
//
// socket.emit ส่ง event ไปหา server: ตัวแรกคือชื่อ event (ต้องตรงกับ @SubscribeMessage ทุกตัวอักษร)
// ตัวถัดไปคือข้อมูลที่จะส่งไปด้วย (object ธรรมดา Socket.IO แปลงเป็น JSON ให้เอง ไม่ต้อง JSON.stringify แบบบท 03)
// emit ส่งแล้วไปต่อทันที ไม่รอ server: อยากรู้ว่า server เก็บแล้วหรือยัง ต้องถามเองทีหลัง (เช่น GET /lesson07/notes)
//
// ตัวอย่าง: ส่ง event 'note:clear' ที่ไม่มีข้อมูลมาด้วย (เขียนเสร็จแล้ว)
//   socket.emit('note:clear');
export function clearNotes(socket: Socket): void {
  socket.emit('note:clear');
}

// ดูว่า server เก็บอะไรไว้แล้ว: REST ธรรมดาแบบบท 01 (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
export async function fetchNotes(baseUrl: string): Promise<NoteBoard> {
  const response = await fetch(`${baseUrl}/lesson07/notes`);
  return response.json();
}

// ข้อ 3: ส่งโน้ต text ไปหา server ทาง event 'note:send' โดยห่อเป็น object ที่มี field text
// แนวทาง: ใช้ socket.emit แบบตัวอย่างด้านบน แต่ส่งข้อมูลไปด้วยเป็นตัวที่สอง ในรูปที่ store.add ฝั่ง server ยอมรับ
export function sendNote(socket: Socket, text: string): void {
  // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
  todo(3);
  void socket;
  void text;
}
