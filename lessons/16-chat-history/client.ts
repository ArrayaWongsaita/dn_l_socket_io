import type { Socket } from 'socket.io-client';
import { ACK_TIMEOUT_MS, NO_ANSWER } from '../15-chat-rooms/client.ts';
import type { RoomName, SavedMessage, SendReply } from './server.ts';

// บท 16: ประวัติข้อความ (ฝั่ง client)
//
// ฝึก: fetch แบบ GET พร้อม query string, response.ok, throw เมื่อ server ตอบ error
//
// เข้าห้องแล้ว หน้าเว็บมีสองทางที่ได้ข้อความ: ของเก่าขอทาง REST ครั้งเดียว (fetch แบบบท 01) ของใหม่มาทาง socket ('chat:message')
// fetch ไม่ throw เมื่อ server ตอบ 404 หรือ 500: ต้องดู response.ok เอง ไม่อย่างนั้น body ของ error กลายเป็น "ประวัติ"
// ข้อความที่มาทางทั้งสองทางพร้อมกันจะซ้ำ จึงตัดตัวซ้ำด้วย id ที่ฐานข้อมูลให้ (mergeById ด้านล่าง)
//
// ตัวอย่าง: ขอรายชื่อห้องจาก GET /lesson16/rooms (เขียนเสร็จแล้ว ใช้เป็นแบบให้ข้อ 3)
export async function fetchRooms(baseUrl: string): Promise<RoomName[]> {
  const response = await fetch(`${baseUrl}/lesson16/rooms`);
  return response.json();
}

// จำนวนข้อความที่หน้าเว็บขอ เมื่อเข้าห้อง
export const HISTORY_LIMIT = 50;

// ส่ง 'chat:send' แบบบท 15 (เขียนเสร็จแล้ว ไม่ใช่โจทย์): ack ของบทนี้มี id ของแถวที่เก็บด้วย
export async function sendMessage(socket: Socket, room: RoomName, text: string): Promise<SendReply> {
  try {
    return await socket.timeout(ACK_TIMEOUT_MS).emitWithAck('chat:send', { room, text });
  } catch {
    return { ok: false, error: NO_ANSWER };
  }
}

// รวมประวัติกับข้อความสดที่มาระหว่างรอ: ตัดซ้ำด้วย id แล้วเรียงตามเวลา ตามด้วย id เมื่อเวลาเท่ากัน
export function mergeById(history: SavedMessage[], live: SavedMessage[]): SavedMessage[] {
  const byId = new Map<number, SavedMessage>();
  for (const message of [...history, ...live]) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id - b.id);
}

// ข้อ 3: ขอประวัติของห้อง room จาก GET /lesson16/rooms/<room>/messages?limit=<limit> แล้วคืนรายการข้อความ
//        ถ้า server ตอบไม่สำเร็จ (เช่น 404, 500) ให้ throw Error ที่บอก status แทนการคืน body ของ error
// แนวทาง: ทำแบบ fetchRooms แต่ใส่ชื่อห้องใน path และ limit ใน query string แล้วดู response.ok ก่อนอ่าน json
export async function fetchHistory(baseUrl: string, room: string, limit = HISTORY_LIMIT): Promise<SavedMessage[]> {
  const response = await fetch(`${baseUrl}/lesson16/rooms/${room}/messages?limit=${limit}`);
  if (!response.ok) throw new Error(`โหลดประวัติไม่ได้ (${response.status})`);
  return response.json();
}
