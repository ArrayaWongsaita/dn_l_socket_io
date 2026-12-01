// บท 18: ให้ server ตัดสาย (ฝั่ง server)
// ฝึก: client.disconnect()
// server ตัดสายของ socket ที่ต่อเข้ามาได้
// ให้มาแล้ว: @ConnectedSocket() ขอ socket ของคนที่ส่ง event มา
// เมื่อ server ตัดสาย client จะได้ event disconnect พร้อม reason

import { Module } from '@nestjs/common';
import { ConnectedSocket, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson18', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson18Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 18';
  }

  // ตัวอย่าง: ตัดสายของคนที่ส่ง event example:disconnect
  @SubscribeMessage('example:disconnect')
  disconnectExample(@ConnectedSocket() socket: Socket): void {
    socket.disconnect();
  }

  @SubscribeMessage('kick')
  kick(@ConnectedSocket() client: Socket): void {
    // ข้อ 1: ตัดสายของคนที่ส่ง kick จาก server
    // แนวทาง: socket ฝั่ง server ก็ตัดสายของตัวเองได้
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
  }
}

@Module({ providers: [Lesson18Gateway] })
export default class Lesson18Module {}
