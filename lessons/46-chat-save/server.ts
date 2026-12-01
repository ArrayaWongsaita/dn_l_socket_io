// บท 46: บันทึกข้อความลงฐานข้อมูล (ฝั่ง server)
// ฝึก: prisma.message.create
// ให้มาแล้ว: chat:send กับ to(room).emit (บท 45) และ PrismaService (บทนี้ให้มา)
// chat:send บันทึกข้อความลงตาราง Message ก่อน แล้วจึงส่ง chat:message ให้ทุกคนในห้อง
// ตาราง Message เก็บ text พร้อม user (ชื่อผู้ส่ง) และ room (ชื่อห้อง)
// ตัวอย่าง: chat:count นับข้อความในห้องจากฐานข้อมูล

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { PrismaModule } from '../../api/prisma-service/prisma.module.ts';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';

@WebSocketGateway({ namespace: 'lesson46', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Namespace;

  constructor(private readonly prisma: PrismaService) {}

  handleConnection(client: Socket): void {
    client.data.name = client.handshake.auth.name;
  }

  // ตัวอย่าง: นับข้อความในห้องจากตาราง Message
  @SubscribeMessage('chat:count')
  count(@MessageBody() room: string) {
    return this.prisma.message.count({ where: { room: { name: room } } });
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('chat:send')
  async onSend(@MessageBody() body: { room: string; text: string }, @ConnectedSocket() client: Socket) {
    const from = client.data.name ?? client.id;
    // ข้อ 1: บันทึกข้อความลงตาราง Message ก่อน แล้วจึงส่ง chat:message
    // แนวทาง: create รับ object ที่มี data: บันทึกห้อง ผู้ส่ง และข้อความ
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

@Module({ imports: [PrismaModule], providers: [ChatGateway] })
export default class Lesson46Module {}
