import type { Socket } from 'socket.io-client';
import { joinRoom } from '../15-chat-rooms/client.ts';
import type { MembersUpdate, RoomName } from './server.ts';

// บท 17: สมาชิกในห้องและการกลับมา (ฝั่ง client)
//
// ฝึก: socket.on('connect') ทุกครั้งที่ต่อติด, emit 'room:join' ซ้ำหลัง reconnect, socket.off ด้วย handler ตัวเดิม
//
// ห้องเป็นของ socket แต่ละตัว และ server ลืมห้องของ socket ทันทีที่มันหลุด
// หลัง reconnect เอง (บท 05) เราได้ socket id ใหม่ที่ยังไม่อยู่ห้องไหนเลย: ข้อความของห้องไม่มาอีก ทั้งที่หน้าเว็บยังบอกว่าอยู่ห้องนั้น
// client จึงต้องขอเข้าห้องเดิมซ้ำเองทุกครั้งที่ต่อติด และ "ห้องเดิม" คือห้องที่อยู่ตอนนั้น ไม่ใช่ห้องตอนเริ่ม
// ฟังก์ชันที่ตั้งหูฟังให้ คืนฟังก์ชัน stop ไว้ถอดหูฟังตัวเดิมออก (แบบ cleanup ของบท 06)
//
// ตัวอย่าง: ฟังรายชื่อสมาชิกที่ server ส่งมา แล้วคืน stop (เขียนเสร็จแล้ว ใช้เป็นแบบให้ข้อ 3)
export function watchMembers(socket: Socket, show: (update: MembersUpdate) => void): () => void {
  socket.on('room:members', show);
  return () => {
    socket.off('room:members', show);
  };
}

// ข้อ 3: ทุกครั้งที่ socket ต่อติด (รวมหลัง reconnect) ให้ขอเข้าห้องที่ getRoom() บอก ณ ตอนนั้น ด้วย joinRoom
//        ถ้า getRoom() ได้ null (ยังไม่ได้เลือกห้อง) ไม่ต้องขอ แล้วคืนฟังก์ชัน stop ที่เลิกฟังด้วย handler ตัวเดิม
// แนวทาง: แบบ watchMembers แต่ฟัง event ที่มาทุกครั้งที่ต่อติด ถาม getRoom() ข้างใน handler และ joinRoom คืน Promise ที่อาจ reject (จับไว้)
export function keepRoom(socket: Socket, getRoom: () => RoomName | null): () => void {
  const onConnect = () => {
    const room = getRoom();
    if (room) joinRoom(socket, room).catch(() => undefined);
  };
  socket.on('connect', onConnect);
  return () => socket.off('connect', onConnect);
}
