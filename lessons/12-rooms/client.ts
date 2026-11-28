import type { Socket } from 'socket.io-client';
import type { RoomName, RoomsReply, SayReply } from './server.ts';

// บท 12: Rooms (ฝั่ง client)
//
// ฝึก: socket.emitWithAck('room:join', ...) แล้วอ่าน ack
//
// ฝั่ง client ไม่มีคำสั่ง join: socket ของ browser เข้าห้องเองไม่ได้ และมองไม่เห็นว่าตัวเองอยู่ห้องไหน
// ทำได้แค่ขอ server ด้วย event (บท 07) แล้วรอคำตอบเป็น ack (บท 09) ว่าตอนนี้อยู่ห้องไหนบ้าง
// รายชื่อที่ได้มีห้องที่ชื่อเป็น id ของ socket เองปนมาด้วยเสมอ (server ใส่ให้ทุก socket)
//
// ตัวอย่าง: ถาม server ว่าอยู่ห้องไหนบ้าง (เขียนเสร็จแล้ว)
export function myRooms(socket: Socket): Promise<string[]> {
  return socket.emitWithAck('room:mine');
}

// ออกจากห้อง และพูดในห้อง (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
export function leaveRoom(socket: Socket, room: RoomName): Promise<RoomsReply> {
  return socket.emitWithAck('room:leave', { room });
}
export function sayInRoom(socket: Socket, room: RoomName, text: string): Promise<SayReply> {
  return socket.emitWithAck('room:say', { room, text });
}

// ข้อ 3: ขอเข้าห้อง room ทาง event 'room:join' ส่ง { room } แล้วรอ ack
//        ถ้าได้ { rooms } ให้คืน { rooms } ที่ตัดห้องที่ชื่อเป็น id ของ socket นี้ออก ถ้าได้ { error } ให้คืนตามที่ได้
// แนวทาง: ถามแบบ Promise ของบท 09 แล้วกรอง array ด้วย socket.id ก่อนคืน
export async function joinRoom(socket: Socket, room: RoomName): Promise<RoomsReply> {
  const reply: RoomsReply = await socket.emitWithAck('room:join', { room });
  if ('error' in reply) return reply;
  return { rooms: reply.rooms.filter((name) => name !== socket.id) };
}
