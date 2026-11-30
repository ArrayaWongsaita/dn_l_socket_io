// บท 34: server ส่งหาทุกคน (ฝั่ง server)
// ฝึก: @WebSocketServer, server.emit
// @WebSocketServer ให้ Nest ใส่ namespace ของ gateway ลงใน server
// server รู้ว่ามี client ไหนต่ออยู่ใน namespace นี้
// การ emit จาก server ส่งถึงทุกคนรวมถึงคนส่ง

import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson34', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson34Gateway {
  // ให้มาแล้ว: ใช้ server เข้าถึง client ใน namespace นี้
  @WebSocketServer() server!: Namespace;

  // ตัวอย่าง: ถาม who แล้วตอบจำนวน client ที่ต่ออยู่
  @SubscribeMessage('who')
  who() {
    return this.server.sockets.size;
  }

  @SubscribeMessage('shout')
  onShout(@MessageBody() text: string) {
    // ข้อ 1: ส่งข้อความที่ได้รับด้วย event shout ให้ทุกคนใน namespace
    // แนวทาง: server คือทุกสายใน namespace การ emit บน server ส่งหาทุกคน
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void text;
  }
}

@Module({ providers: [Lesson34Gateway] })
export default class Lesson34Module {}
