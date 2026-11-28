import { Logger, Module, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, type OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets';
import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import type { Namespace, Socket } from 'socket.io';
import { findUser, type User } from '../14-handshake-auth/server.ts';

// บท 15: ห้องแชท (ฝั่ง server)
//
// ฝึก: client.join(room) + ack, this.server.to(room).emit, client.rooms, client.data.user
//
// แชทจริงเอาของสี่บทมาต่อกัน: ระบุตัวตนตอน handshake (บท 14), ห้อง (บท 12), ack (บท 09), DTO + ValidationPipe (บท 10)
// ทุก socket ที่ต่อติดมี client.data.user แล้ว (middleware ด้านล่างเขียนเสร็จแล้ว) ชื่อคนส่งจึงมาจาก server เสมอ
// เข้าห้องแล้วตอบ ack ให้คนขอ และบอกทั้งห้องด้วยข้อความของระบบ ส่วนข้อความแชทส่งได้เฉพาะห้องที่ตัวเองอยู่
// ข้อความทุกอันมีรูปเดียวกัน { room, from, text, at } ไปทาง event 'chat:message' (ข้อความของระบบ from เป็น SYSTEM)
//
// ตัวอย่าง: event 'room:list' ตอบ (ack) รายชื่อห้องที่มี (เขียนเสร็จแล้ว)
//   @SubscribeMessage('room:list')
//   list(): string[] {
//     return [...ROOMS];
//   }

export type { User };
// ห้องของบทนี้ ชื่อตรงกับห้องใน seed ของบท 16 (บทนี้ยังเก็บทุกอย่างไว้ในหน่วยความจำ)
export const ROOMS = ['General', 'Random', 'Tech'] as const;
export type RoomName = (typeof ROOMS)[number];
export const SYSTEM = 'ระบบ';
export type ChatMessage = { room: RoomName; from: string; text: string; at: string };
export type JoinReply = { ok: true; room: RoomName };
export type SendReply = { ok: true } | { ok: false; error: string };

// ข้อความใหม่หนึ่งอัน ประทับเวลาที่ server (เขียนเสร็จแล้ว)
export function makeMessage(room: RoomName, from: string, text: string): ChatMessage {
  return { room, from, text, at: new Date().toISOString() };
}

// body ของ 'room:join' และ 'room:leave': ห้องต้องอยู่ใน ROOMS
export class RoomDto {
  @IsIn(ROOMS)
  room!: RoomName;
}

// body ของ 'chat:send': ห้องต้องอยู่ใน ROOMS และ text ยาว 1 ถึง 500 ตัวอักษร
export class SendMessageDto {
  @IsIn(ROOMS)
  room!: RoomName;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  text!: string;
}

// ValidationPipe แบบบท 10: ผิดกฎเมื่อไร handler ไม่ถูกเรียก client ได้ 'exception' แทน ack
const wsValidation = new ValidationPipe({
  exceptionFactory: (errors) => new WsException(errors.flatMap((error) => Object.values(error.constraints ?? {})).join(', ')),
});

@WebSocketGateway({
  namespace: 'lesson15',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
@UsePipes(wsValidation)
export class ChatGateway implements OnGatewayInit {
  private readonly logger = new Logger('Lesson15');

  @WebSocketServer()
  server!: Namespace;

  // middleware แบบบท 14 (เขียนเสร็จแล้ว): token ไม่อยู่ในตาราง = ไม่ให้ต่อ ผ่านแล้วมี socket.data.user
  afterInit(server: Namespace): void {
    server.use((socket, next) => {
      const user = findUser(socket.handshake.auth.token);
      if (!user) return next(new Error('ไม่รู้จัก token นี้'));
      socket.data.user = user;
      next();
    });
  }

  // ผู้ใช้ของ socket นี้ (middleware รับรองแล้วว่ามี)
  userOf(client: Socket): User {
    return client.data.user as User;
  }

  @SubscribeMessage('room:list')
  list(): string[] {
    return [...ROOMS];
  }

  // ข้อ 1: ใส่ client เข้าห้อง body.room แล้วบอกทุกคนในห้องนั้น (รวมคนที่เพิ่งเข้า) ทาง 'chat:message'
  //        ด้วยข้อความของระบบ '<ชื่อ> เข้าห้อง' (from เป็น SYSTEM) แล้วตอบ ack { ok: true, room }
  // แนวทาง: เข้าห้องก่อนแล้วค่อยส่ง (ส่งก่อน คนเข้าใหม่ไม่ได้ข่าวของตัวเอง) ส่งผ่าน this.server แบบบท 12 และสร้างข้อความด้วย makeMessage
  @SubscribeMessage('room:join')
  onJoin(@ConnectedSocket() client: Socket, @MessageBody() body: RoomDto): JoinReply {
    const name = this.userOf(client).name;
    client.join(body.room);
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, SYSTEM, `${name} เข้าห้อง`));
    this.logger.log(`${name} เข้าห้อง ${body.room}`);
    return { ok: true, room: body.room };
  }

  // ออกจากห้อง (เขียนเสร็จแล้ว): ออกก่อน แล้วบอกคนที่ยังอยู่
  @SubscribeMessage('room:leave')
  onLeave(@ConnectedSocket() client: Socket, @MessageBody() body: RoomDto): JoinReply {
    const name = this.userOf(client).name;
    client.leave(body.room);
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, SYSTEM, `${name} ออกจากห้อง`));
    this.logger.log(`${name} ออกจากห้อง ${body.room}`);
    return { ok: true, room: body.room };
  }

  // ข้อ 2: ส่งข้อความแชท: ถ้า client ไม่ได้อยู่ห้อง body.room ให้ตอบ { ok: false, error: 'ยังไม่ได้อยู่ห้อง <ห้อง>' } และไม่ส่งอะไร
  //        ถ้าอยู่ ส่งข้อความถึงทุกคนในห้องทาง 'chat:message' โดย from เป็นชื่อผู้ใช้ของ socket นี้ แล้วตอบ { ok: true }
  // แนวทาง: ห้องที่ socket อยู่ดูได้จาก client.rooms (บท 12) ส่วนชื่อที่เชื่อได้มาจาก middleware (บท 14) ไม่ใช่จาก body
  @SubscribeMessage('chat:send')
  onSend(@ConnectedSocket() client: Socket, @MessageBody() body: SendMessageDto): SendReply {
    if (!client.rooms.has(body.room)) return { ok: false, error: `ยังไม่ได้อยู่ห้อง ${body.room}` };
    const message = makeMessage(body.room, this.userOf(client).name, body.text);
    this.server.to(body.room).emit('chat:message', message);
    return { ok: true };
  }
}

@Module({ providers: [ChatGateway] })
export default class Lesson15Module {}
