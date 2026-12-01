// บท 35: ทุกคนยกเว้นฉัน (ฝั่ง server)
// ฝึก: client.broadcast.emit
// client คือ socket ของคนที่ส่ง event เข้ามา
// broadcast คือส่งหาทุกคนยกเว้นสายนี้
// คนอื่นใน namespace เดียวกันจะได้รับ event

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson35', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson35Gateway {
  @WebSocketServer() server!: Namespace;

  @SubscribeMessage('who')
  who() {
    return this.server.sockets.size;
  }

  @SubscribeMessage('shout')
  onShout(@MessageBody() text: string, @ConnectedSocket() client: Socket) {
    this.server.emit('shout', text);
    // ตัวอย่าง: แจ้งคนอื่นว่ามีคนส่ง shout
    client.broadcast.emit('shout:notice');
  }

  @SubscribeMessage('shout:others')
  onShoutOthers(@MessageBody() text: string, @ConnectedSocket() client: Socket) {
    // ข้อ 1: ส่งข้อความเดิมด้วย event shout ให้ทุกคนยกเว้นคนส่ง
    // แนวทาง: broadcast คือส่งหาทุกคนยกเว้นสายนี้
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void text;
    void client;
  }
}

@Module({ providers: [Lesson35Gateway] })
export default class Lesson35Module {}
