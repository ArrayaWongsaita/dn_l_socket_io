import { Controller, Get, Logger, Module, Param, Query, UsePipes, ValidationPipe } from '@nestjs/common';
import { ConnectedSocket, MessageBody, type OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer, WsException } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { PrismaModule } from '../../api/prisma-service/prisma.module.ts';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';
import { findUser, type User } from '../14-handshake-auth/server.ts';
import { type ChatMessage, makeMessage, ROOMS, RoomDto, type RoomName, SendMessageDto, SYSTEM } from '../15-chat-rooms/server.ts';

// บท 16: ประวัติข้อความ (ฝั่ง server)
//
// ฝึก: prisma.message.create (include), async/await ใน handler, prisma.message.findMany (where, orderBy, take), REST GET
//
// แชทของบท 15 เก็บอะไรไว้ในหน่วยความจำ: ปิด server หรือเปิดแท็บใหม่ ข้อความเก่าหายหมด
// บทนี้เก็บทุกข้อความลงตาราง Message ของ PostgreSQL ก่อน แล้วค่อยส่งแถวที่เก็บแล้ว (มี id และเวลาจากฐานข้อมูล) เข้าห้อง
// ส่วนประวัติขอทาง REST: GET /lesson16/rooms/:name/messages?limit=50 ได้ข้อความล่าสุดของห้อง เรียงเก่าไปใหม่
// socket ส่งของใหม่ที่เกิดขึ้นตอนนี้ REST ตอบของเก่าที่เก็บไว้ หน้าเว็บใช้ทั้งสองทาง
//
// ตัวอย่าง: GET /lesson16/rooms อ่านชื่อห้องจากตาราง Room (เขียนเสร็จแล้ว อยู่ใน RoomsController ด้านล่าง)
//   const rooms = await this.prisma.room.findMany({ orderBy: { id: 'asc' }, select: { name: true } });
//   return rooms.map((room) => room.name);

export type { ChatMessage, RoomName, User };
// ข้อความที่เก็บแล้ว: id และ at มาจากแถวในตาราง Message (ข้อความของระบบ '<ชื่อ> เข้าห้อง' ไม่ถูกเก็บ จึงไม่มี id)
export type SavedMessage = { id: number; room: string; from: string; text: string; at: string };
export type SendReply = { ok: true; id: number } | { ok: false; error: string };
// แถวของ Message ที่ include ชื่อผู้ส่งมาด้วย
export type MessageRow = { id: number; text: string; createdAt: Date; user: { name: string } };

// จำนวนข้อความที่ GET .../messages ส่งให้ ถ้าไม่บอก limit มา (และมากสุดที่ยอมให้ขอ)
export const DEFAULT_LIMIT = 50;
export const MAX_LIMIT = 100;

// แปลงแถวจากฐานข้อมูลเป็นข้อความที่ส่งให้ client (เขียนเสร็จแล้ว)
export function toMessage(row: MessageRow, room: string): SavedMessage {
  return { id: row.id, room, from: row.user.name, text: row.text, at: row.createdAt.toISOString() };
}

// อ่าน ?limit= จาก url (เป็นข้อความเสมอ): ไม่มีหรือผิด ได้ DEFAULT_LIMIT, มากเกินได้ MAX_LIMIT (เขียนเสร็จแล้ว)
export function toLimit(raw: string | undefined): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return DEFAULT_LIMIT;
  return Math.min(n, MAX_LIMIT);
}

// ValidationPipe แบบบท 10 และ 15: body ผิดกฎ handler ไม่ถูกเรียก client ได้ 'exception'
const wsValidation = new ValidationPipe({
  exceptionFactory: (errors) => new WsException(errors.flatMap((error) => Object.values(error.constraints ?? {})).join(', ')),
});

@WebSocketGateway({
  namespace: 'lesson16',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
@UsePipes(wsValidation)
export class ChatGateway implements OnGatewayInit {
  private readonly logger = new Logger('Lesson16');

  @WebSocketServer()
  server!: Namespace;

  // Nest ส่ง PrismaService (การเชื่อมต่อกับ PostgreSQL) มาให้ทาง constructor
  constructor(private readonly prisma: PrismaService) {}

  // middleware แบบบท 14 (เขียนเสร็จแล้ว): token ไม่อยู่ในตาราง = ไม่ให้ต่อ ผ่านแล้วมี socket.data.user = { id, name }
  afterInit(server: Namespace): void {
    server.use((socket, next) => {
      const user = findUser(socket.handshake.auth.token);
      if (!user) return next(new Error('ไม่รู้จัก token นี้'));
      socket.data.user = user;
      next();
    });
  }

  // ผู้ใช้ของ socket นี้ (middleware รับรองแล้วว่ามี) id ตรงกับตาราง User
  userOf(client: Socket): User {
    return client.data.user as User;
  }

  @SubscribeMessage('room:list')
  list(): string[] {
    return [...ROOMS];
  }

  // เข้าห้อง และออกจากห้อง แบบบท 15 (เขียนเสร็จแล้ว) ข้อความของระบบส่งสดๆ ไม่ได้เก็บลงฐานข้อมูล
  @SubscribeMessage('room:join')
  onJoin(@ConnectedSocket() client: Socket, @MessageBody() body: RoomDto): { ok: true; room: RoomName } {
    const name = this.userOf(client).name;
    client.join(body.room);
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, SYSTEM, `${name} เข้าห้อง`));
    this.logger.log(`${name} เข้าห้อง ${body.room}`);
    return { ok: true, room: body.room };
  }

  @SubscribeMessage('room:leave')
  onLeave(@ConnectedSocket() client: Socket, @MessageBody() body: RoomDto): { ok: true; room: RoomName } {
    const name = this.userOf(client).name;
    client.leave(body.room);
    this.server.to(body.room).emit('chat:message', makeMessage(body.room, SYSTEM, `${name} ออกจากห้อง`));
    return { ok: true, room: body.room };
  }

  // ข้อ 1: เก็บข้อความลงตาราง Message ก่อน (ผู้ส่งคือผู้ใช้ของ socket นี้ ห้องคือห้องที่ชื่อ body.room)
  //        แล้วส่งแถวที่เก็บแล้ว (แปลงด้วย toMessage) ถึงทุกคนในห้องทาง 'chat:message' และตอบ ack { ok: true, id }
  //        ใน create({ data, include }) ช่องความสัมพันธ์อยู่ใต้ data และใช้ connect กับคีย์ของแถวเดิม
  // แนวทาง: ต่อ user ด้วย id และ room ด้วยชื่อ ขอชื่อผู้ใช้ผ่าน include ที่อยู่ระดับเดียวกับ data แล้ว await ก่อนส่ง
  @SubscribeMessage('chat:send')
  async onSend(@ConnectedSocket() client: Socket, @MessageBody() body: SendMessageDto): Promise<SendReply> {
    if (!client.rooms.has(body.room)) return { ok: false, error: `ยังไม่ได้อยู่ห้อง ${body.room}` }; // แบบบท 15 (ให้มาแล้ว)
    const row = await this.prisma.message.create({
      data: { text: body.text, user: { connect: { id: this.userOf(client).id } }, room: { connect: { name: body.room } } },
      include: { user: { select: { name: true } } },
    });
    const message = toMessage(row, body.room);
    this.server.to(body.room).emit('chat:message', message);
    return { ok: true, id: message.id };
  }
}

// REST ของบทนี้: ประวัติอ่านทาง HTTP ธรรมดา แบบบท 01
@Controller('lesson16/rooms')
export class RoomsController {
  constructor(private readonly prisma: PrismaService) {}

  // ตัวอย่างในหัวไฟล์: GET /lesson16/rooms
  @Get()
  async rooms(): Promise<string[]> {
    const rooms = await this.prisma.room.findMany({ orderBy: { id: 'asc' }, select: { name: true } });
    return rooms.map((room) => room.name);
  }

  // GET /lesson16/rooms/:name/messages?limit=50 (เขียนเสร็จแล้ว: อ่าน limit แล้วให้ latest ทำงาน)
  @Get(':name/messages')
  messages(@Param('name') name: string, @Query('limit') limit?: string): Promise<SavedMessage[]> {
    return this.latest(name, toLimit(limit));
  }

  // ข้อ 2: คืนข้อความล่าสุด limit อันของห้องที่ชื่อ room เรียงจากเก่าไปใหม่ แต่ละอันมีชื่อผู้ส่ง (แปลงด้วย toMessage)
  //        ห้องที่ไม่มีหรือยังไม่มีข้อความ ได้ []
  //        เวลาเท่ากัน ให้ข้อความที่มี id มากกว่าถือว่าใหม่กว่า
  // แนวทาง: ซ้อนชื่อห้องใต้ field ความสัมพันธ์ใน where ใช้ orderBy แบบ array เรียง createdAt แล้ว id จากมากไปน้อยก่อน take และกลับลำดับก่อนคืน
  async latest(room: string, limit: number): Promise<SavedMessage[]> {
    const rows = await this.prisma.message.findMany({
      where: { room: { name: room } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      include: { user: { select: { name: true } } },
    });
    return rows.reverse().map((row) => toMessage(row, room));
  }
}

// PrismaModule ใส่ไว้ให้ check เปิด module นี้เดี่ยวๆ ได้ (ในแอปจริง AppModule ใส่ไว้แล้ว ใส่ซ้ำไม่เป็นไร)
@Module({ imports: [PrismaModule], controllers: [RoomsController], providers: [ChatGateway] })
export default class Lesson16Module {}
