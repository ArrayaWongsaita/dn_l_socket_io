// บท 47: ประวัติรวมกับข้อความสด (ฝั่ง server)
// ให้มาแล้ว: gateway แชท (บท 44–45) ที่บันทึกข้อความและส่ง chat:message และ REST ประวัติ (บท 46)
// บทนี้ฝั่ง server ไม่มีอะไรใหม่: client ขอประวัติทาง REST แล้วรวมกับ chat:message เอง
// gateway ส่ง { from, text }; REST ตอบประวัติของห้องเป็น { from, text } เรียงใหม่ไปเก่า

import { Controller, Get, Module, Param } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { PrismaModule } from '../../api/prisma-service/prisma.module.ts';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';

@WebSocketGateway({ namespace: 'lesson47', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Namespace;

  constructor(private readonly prisma: PrismaService) {}

  handleConnection(client: Socket): void {
    client.data.name = client.handshake.auth.name;
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('chat:send')
  async onSend(@MessageBody() body: { room: string; text: string }, @ConnectedSocket() client: Socket) {
    const from = client.data.name ?? client.id;
    await this.prisma.message.create({
      data: {
        text: body.text,
        user: { connectOrCreate: { where: { name: from }, create: { name: from } } },
        room: { connectOrCreate: { where: { name: body.room }, create: { name: body.room } } },
      },
    });
    this.server.to(body.room).emit('chat:message', { from, text: body.text });
  }
}

@Controller('lesson47')
export class HistoryController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('rooms/:room/messages')
  async history(@Param('room') room: string) {
    const rows = await this.prisma.message.findMany({
      where: { room: { name: room } },
      orderBy: { id: 'desc' },
      take: 50,
      select: { text: true, user: { select: { name: true } } },
    });
    return rows.map((row) => ({ from: row.user.name, text: row.text }));
  }
}

@Module({ imports: [PrismaModule], controllers: [HistoryController], providers: [ChatGateway] })
export default class Lesson47Module {}
