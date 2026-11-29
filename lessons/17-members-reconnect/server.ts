import { Logger, Module, UsePipes, ValidationPipe } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { findUser, type User } from '../14-handshake-auth/server.ts';
import { type ChatMessage, type JoinReply, makeMessage, ROOMS, RoomDto, type RoomName, SendMessageDto, type SendReply, SYSTEM } from '../15-chat-rooms/server.ts';

// บท 17: สมาชิกในห้องและการกลับมา (ฝั่ง server)
//
// ฝึก: this.server.in(room).fetchSockets(), socket.data.user, event 'disconnecting', client.rooms
//
// แชทของบท 15-16 ไม่บอกว่าตอนนี้ใครอยู่ในห้องบ้าง บทนี้ server ส่ง 'room:members' { room, members } ถึงทั้งห้องทุกครั้งที่มีคนเข้า ออก หรือหลุด
// รายชื่อถามจาก server เองด้วย fetchSockets (ได้ทุก socket ในห้อง) แล้วเอาชื่อจาก socket.data.user ของบท 14
// คนเดียวเปิดสองแท็บ = สอง socket แต่เป็นสมาชิกคนเดียว ชื่อในรายชื่อจึงไม่ซ้ำ และเรียงตามตัวอักษร
// ตอนหลุด handleDisconnect มาช้าไป: socket ออกจากทุกห้องไปแล้ว ห้องที่เคยอยู่ต้องอ่านตอน 'disconnecting' ซึ่งมาก่อน
//
// ตัวอย่าง: event 'room:count' ตอบ (ack) ว่าห้องนี้มีกี่ socket (เขียนเสร็จแล้ว อยู่ในคลาสด้านล่าง)
//   const sockets = await this.server.in(body.room).fetchSockets();
//   return { room: body.room, sockets: sockets.length };

export type { ChatMessage, JoinReply, RoomName, SendReply, User };
// สิ่งที่ server ส่งทาง 'room:members': ชื่อสมาชิกของห้อง ไม่ซ้ำ เรียงตามตัวอักษร
export type MembersUpdate = { room: string; members: string[] };
export type CountReply = { room: RoomName; sockets: number };

// ValidationPipe แบบบท 10 และ 15: body ผิดกฎ handler ไม่ถูกเรียก client ได้ 'exception'
const wsValidation = new ValidationPipe({
  exceptionFactory: (errors) => new WsException(errors.flatMap((error) => Object.values(error.constraints ?? {})).join(', ')),
});

@WebSocketGateway({
  namespace: 'lesson17',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
@UsePipes(wsValidation)
export class ChatGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger('Lesson17');

  @WebSocketServer()
  server!: Namespace;

  // ห้องที่ handleDisconnect เห็นใน client.rooms ครั้งล่าสุด (ให้ check ดู)
  roomsAtDisconnect: string[] = [];

  // middleware แบบบท 14 (เขียนเสร็จแล้ว): token ไม่อยู่ในตาราง = ไม่ให้ต่อ ผ่านแล้วมี socket.data.user = { id, name }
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

  // ส่งรายชื่อสมาชิกล่าสุดของห้อง room ถึงทุกคนในห้อง (เขียนเสร็จแล้ว) except คือ id ของ socket ที่กำลังจะไป ไม่นับมัน
  async announce(room: string, except?: string): Promise<void> {
    const update: MembersUpdate = { room, members: await this.membersOf(room, except) };
    this.server.to(room).emit('room:members', update);
  }

  // ข้อ 1: คืนชื่อสมาชิกทุกคนในห้อง room (ชื่อจาก socket.data.user ของแต่ละ socket) ไม่ซ้ำ เรียงตามตัวอักษร
  //        ถ้าให้ except มา (id ของ socket หนึ่ง) ไม่นับ socket นั้น แต่ยังนับแท็บอื่นของคนเดียวกัน
  // แนวทาง: ถาม server ว่าห้องนี้มี socket ไหนบ้างแบบตัวอย่าง room:count (ไม่เอา socket except ด้วย .except หรือกรองด้วย id) แล้วตัดชื่อซ้ำด้วย Set ก่อนเรียง
  async membersOf(room: string, except?: string): Promise<string[]> {
    const sockets = await this.server.in(room).except(except ?? []).fetchSockets();
    const names = new Set(sockets.map((socket) => (socket.data.user as User).name));
    return [...names].sort();
  }

  // ข้อ 2: ตั้งหูฟัง 'disconnecting' ของ client นี้ ตอนมันกำลังหลุด ให้บอกทุกห้องที่มันอยู่ (ยกเว้นห้องที่ชื่อเป็น id ของมันเอง)
  //        ว่าสมาชิกเหลือใครบ้าง ด้วย this.announce(ห้อง, client.id)
  // แนวทาง: client.on ของ socket ฝั่ง server ฟัง event ของมันเองได้ ตอน 'disconnecting' client.rooms ยังครบอยู่ (ทุก socket อยู่ในห้องชื่อ id ของตัวเองเสมอ)
  handleConnection(client: Socket): void {
    client.on('disconnecting', () => {
      for (const room of client.rooms) {
        if (room !== client.id) void this.announce(room, client.id);
      }
    });
  }

  // Nest เรียกเมื่อหลุดไปแล้ว (เขียนเสร็จแล้ว): ถึงตอนนี้ socket ออกจากทุกห้องไปแล้ว client.rooms จึงว่าง
  handleDisconnect(client: Socket): void {
    const rooms = [...client.rooms];
    this.roomsAtDisconnect = rooms;
    this.logger.log(`${this.userOf(client)?.name} หลุด ตอนนี้ client.rooms เหลือ [${rooms.join(', ')}]`);
  }

  // ตัวอย่างในหัวไฟล์: นับ socket ในห้อง (คนเดียวสองแท็บ นับเป็น 2)
  @SubscribeMessage('room:count')
  async count(@MessageBody() body: RoomDto): Promise<CountReply> {
    const sockets = await this.server
      .in(body.room)
      .fetchSockets();
    return {
      room: body.room,
      sockets: sockets.length,
    };
  }

  @SubscribeMessage('room:list')
  list(): RoomName[] {
    return [...ROOMS];
  }

  // เข้าห้อง และออกจากห้อง แบบบท 15 (เขียนเสร็จแล้ว) แล้วบอกรายชื่อสมาชิกใหม่ให้ทั้งห้อง (ใช้ข้อ 1)
  @SubscribeMessage('room:join')
  async onJoin(@ConnectedSocket() client: Socket, @MessageBody() body: RoomDto): Promise<JoinReply> {
    const name = this.userOf(client).name;
    await client.join(body.room);
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, SYSTEM, `${name} เข้าห้อง`));
    await this.announce(body.room);
    return { ok: true, room: body.room };
  }

  @SubscribeMessage('room:leave')
  async onLeave(@ConnectedSocket() client: Socket, @MessageBody() body: RoomDto): Promise<JoinReply> {
    const name = this.userOf(client).name;
    await client.leave(body.room);
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, SYSTEM, `${name} ออกจากห้อง`));
    await this.announce(body.room);
    return { ok: true, room: body.room };
  }

  // ส่งข้อความแชทแบบบท 15 (เขียนเสร็จแล้ว ไม่ได้เก็บลงฐานข้อมูล: บทนี้ดูเรื่องสมาชิก ประวัติอยู่บท 16)
  @SubscribeMessage('chat:send')
  onSend(@ConnectedSocket() client: Socket, @MessageBody() body: SendMessageDto): SendReply {
    if (!client.rooms.has(body.room)) return { ok: false, error: `ยังไม่ได้อยู่ห้อง ${body.room}` };
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, this.userOf(client).name, body.text));
    return { ok: true };
  }
}

// ห้องของบทนี้ (เหมือนบท 15)
export { ROOMS };

@Module({ providers: [ChatGateway] })
export default class Lesson17Module {}
