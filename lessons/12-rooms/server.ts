import { Logger, Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

// บท 12: Rooms (ฝั่ง server)
//
// ฝึก: client.join(room), this.server.to(room).emit
//
// บท 11 ส่งหาทุกคนใน namespace (server.emit) หรือทุกคนยกเว้นคนส่ง (client.broadcast.emit)
// ห้อง (room) คือกลุ่มของ socket ที่ server จัดเอง: client.join('red') ใส่ socket เข้าห้อง, client.leave('red') เอาออก
// แล้ว this.server.to('red').emit(...) ส่งถึงเฉพาะคนในห้อง red; client.to('red').emit(...) ถึงคนในห้องยกเว้นคนส่ง
// ห้องมีอยู่ที่ server เท่านั้น: client ไม่รู้ว่าตัวเองอยู่ห้องไหน ต้องถาม server (client.rooms คือ Set ของชื่อห้อง)
// ทุก socket อยู่ในห้องที่ชื่อเป็น id ของตัวเองตั้งแต่ต่อเข้ามา และออกจากทุกห้องเองเมื่อหลุด
//
// ตัวอย่าง: event 'room:mine' ตอบ (ack) ว่า socket นี้อยู่ห้องไหนบ้าง (เขียนเสร็จแล้ว)
//   @SubscribeMessage('room:mine')
//   mine(@ConnectedSocket() client: Socket): string[] {
//     return [...client.rooms];
//   }

export const ROOMS = ['red', 'blue'] as const;
export type RoomName = (typeof ROOMS)[number];
export type RoomsReply = { rooms: string[] } | { error: string };
export type SayReply = { ok: true } | { error: string };
export type Said = { room: RoomName; from: string; text: string };
export type Joined = { room: RoomName; id: string };

// ข้อมูลจาก client เชื่อไม่ได้ (บท 07): ยอมเฉพาะ { room: 'red' | 'blue' }
export function toRoom(body: unknown): RoomName | null {
  const room = typeof body === 'object' && body !== null ? (body as { room?: unknown }).room : undefined;
  return ROOMS.find((name) => name === room) ?? null;
}

// ยอมเฉพาะ { room, text } ที่ text เป็นข้อความไม่ว่าง
export function toSaid(from: string, body: unknown): Said | null {
  const room = toRoom(body);
  const raw = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
  const text = typeof raw === 'string' ? raw.trim().slice(0, 100) : '';
  return room && text ? { room, from, text } : null;
}

@WebSocketGateway({
  namespace: 'lesson12',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson12Gateway {
  private readonly logger = new Logger('Lesson12');

  @WebSocketServer()
  server!: Namespace;

  @SubscribeMessage('room:mine')
  mine(@ConnectedSocket() client: Socket): string[] {
    return [...client.rooms];
  }

  // client ส่ง 'room:join' { room } มา: ตรวจชื่อห้อง ใส่เข้าห้อง (ข้อ 1) บอกคนที่อยู่ในห้องก่อนแล้ว และตอบรายชื่อห้องเป็น ack
  @SubscribeMessage('room:join')
  onJoin(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): RoomsReply {
    const room = toRoom(body);
    if (!room) return { error: 'มีแค่ห้อง red กับ blue' };
    const rooms = this.join(client, room);
    this.logger.log(`${client.id} เข้าห้อง ${room}`);
    // client.to(room) = คนในห้องยกเว้นคนส่ง: คนที่อยู่ก่อนรู้ว่ามีคนใหม่ คนใหม่ไม่ได้ข่าวของตัวเอง
    client.to(room).emit('room:joined', { room, id: client.id } satisfies Joined);
    return { rooms };
  }

  // ข้อ 1: ใส่ client เข้าห้อง room แล้วคืนรายชื่อห้องทั้งหมดที่ client อยู่ตอนนี้ (เป็น array)
  // แนวทาง: socket ของ client มีเมธอดเข้าห้อง ส่วนรายชื่อห้องดูวิธีจากตัวอย่าง mine
  join(client: Socket, room: RoomName): string[] {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
    void room;
    return [];
  }

  // ออกจากห้อง (เขียนเสร็จแล้ว): ออกแล้วไม่ได้ข้อความของห้องนั้นอีก
  @SubscribeMessage('room:leave')
  onLeave(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): RoomsReply {
    const room = toRoom(body);
    if (!room) return { error: 'มีแค่ห้อง red กับ blue' };
    client.leave(room);
    this.logger.log(`${client.id} ออกจากห้อง ${room}`);
    return { rooms: [...client.rooms] };
  }

  // client ส่ง 'room:say' { room, text } มา: ยอมเฉพาะคนที่อยู่ในห้องนั้น แล้วส่งต่อให้ทั้งห้อง (ข้อ 2)
  @SubscribeMessage('room:say')
  onSay(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): SayReply {
    const said = toSaid(client.id, body);
    if (!said) return { error: 'ต้องส่ง { room: red หรือ blue, text } มา' };
    // server ส่งเข้าห้องไหนก็ได้ แม้คนส่งไม่ได้อยู่ในห้อง: ถ้าไม่ตรวจตรงนี้ ใครก็พูดเข้าห้องคนอื่นได้
    if (!client.rooms.has(said.room)) return { error: `ยังไม่ได้อยู่ห้อง ${said.room}` };
    this.say(said);
    return { ok: true };
  }

  // ข้อ 2: ส่ง said ถึงทุกคนในห้อง said.room (รวมคนส่งด้วย) ทาง event 'room:said'
  // แนวทาง: แบบบท 11 ที่ส่งผ่าน this.server แต่เลือกห้องก่อน emit
  say(said: Said): void {
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    void said;
  }
}

@Module({ providers: [Lesson12Gateway] })
export default class Lesson12Module {}
