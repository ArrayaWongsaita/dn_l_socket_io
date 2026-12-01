// บท 45: ส่งข้อความเข้าห้อง (ฝั่ง server)
// ฝึก: chat:send, to(room).emit
// ให้มาแล้ว: room:join (บท 44) และชื่อผู้ส่งจาก handshake.auth (บท 43)
// handleConnection เก็บชื่อที่ client ส่งมาไว้ใน socket.data.name
// chat:send รับ { room, text } แล้วส่ง chat:message ให้ทุกคนในห้อง
// ตัวอย่าง: who ตอบชื่อที่เก็บไว้ใน socket.data.name

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson45', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Namespace;

  handleConnection(client: Socket): void {
    client.data.name = client.handshake.auth.name;
  }

  // ตัวอย่าง: ตอบชื่อของผู้ส่ง event
  @SubscribeMessage('who')
  onWho(@ConnectedSocket() client: Socket) {
    return client.data.name;
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('chat:send')
  onSend(@MessageBody() body: { room: string; text: string }, @ConnectedSocket() client: Socket) {
    // ข้อ 1: ส่งข้อความไปให้ทุกคนในห้อง room ด้วย event chat:message พร้อมชื่อผู้ส่งและข้อความ
    // แนวทาง: ส่งเข้าห้องด้วย event chat:message พร้อมชื่อผู้ส่งกับข้อความ
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void body;
    void client;
  }
}

@Module({ providers: [ChatGateway] })
export default class Lesson45Module {}
