import type { Socket } from 'socket.io-client';
import { todo } from '../../kit/todo.ts';
import type { JoinReply, RoomName, SendReply } from './server.ts';

// บท 15: ห้องแชท (ฝั่ง client)
//
// ฝึก: socket.timeout(ms).emitWithAck, try/catch ตอนหมดเวลา
//
// ทุกคำขอของห้องแชทเป็นคำถามที่รอ ack (บท 09): ขอรายชื่อห้อง ขอเข้า ขอออก ขอส่งข้อความ
// แต่ server ไม่ตอบ ack ทุกครั้ง: body ผิดกฎของ DTO (เช่น text ว่าง) handler ไม่ถูกเรียก ได้ 'exception' แทน (บท 10)
// ถ้ารอไม่มีกำหนด หน้าแชทค้างไปตลอด จึงตั้งเส้นตายด้วย timeout แล้วเปลี่ยน "หมดเวลา" เป็นคำตอบที่หน้าเว็บแสดงได้
//
// ตัวอย่าง: ขอรายชื่อห้องจาก server (เขียนเสร็จแล้ว)
export function listRooms(socket: Socket): Promise<RoomName[]> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:list');
}

// เส้นตายของทุกคำขอในบทนี้
export const ACK_TIMEOUT_MS = 2000;
// คำตอบที่ sendMessage คืนเมื่อ server ไม่ตอบภายในเส้นตาย
export const NO_ANSWER = 'server ไม่ตอบภายใน 2 วินาที';

// เข้าห้อง และออกจากห้อง (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
export function joinRoom(socket: Socket, room: RoomName): Promise<JoinReply> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room });
}
export function leaveRoom(socket: Socket, room: RoomName): Promise<JoinReply> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:leave', { room });
}

// ข้อ 3: ส่ง 'chat:send' { room, text } แล้วคืน ack ของ server ({ ok: true } หรือ { ok: false, error })
//        ถ้า server ไม่ตอบภายใน ACK_TIMEOUT_MS ให้คืน { ok: false, error: NO_ANSWER } (ห้าม throw ห้ามค้าง)
// แนวทาง: รอ ack แบบมีเส้นตายของบท 09 ตอนหมดเวลา emitWithAck จะ reject จึงจับไว้แล้วเปลี่ยนเป็นคำตอบ
export async function sendMessage(socket: Socket, room: RoomName, text: string): Promise<SendReply> {
  // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
  todo(3);
  void socket;
  void room;
  void text;
  return { ok: false, error: 'ข้อ 3 ยังไม่ทำ' };
}
