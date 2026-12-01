// บท 25: server ส่ง event หา client (ฝั่ง server)
// ฝึก: client.emit(event, data)
// client ใน handleConnection คือ socket ของแท็บที่เพิ่งต่อ
// client.emit ส่ง event ไปให้แค่แท็บนั้น ไม่ต้องรอให้ใครถามก่อน
// ให้มาแล้ว: @ConnectedSocket (บท 18) และ @MessageBody (บท 24)

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, type OnGatewayConnection } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson25', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson25Gateway implements OnGatewayConnection {
  // ตัวอย่าง: ตอบกลับคนที่ส่ง echo ด้วย client.emit
  @SubscribeMessage('echo')
  echo(@MessageBody() text: string, @ConnectedSocket() client: Socket): void {
    client.emit('echo:reply', text);
  }

  handleConnection(client: Socket): void {
    // ข้อ 1: ส่ง event ชื่อ welcome พร้อมข้อความทักทายที่ไม่ว่างไปให้คนที่เพิ่งต่อ
    // แนวทาง: client ใน handleConnection คือสายของคนที่เพิ่งต่อ ให้ส่ง event ออกไปจากสายนั้น
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
  }
}

@Module({ providers: [Lesson25Gateway] })
export default class Lesson25Module {}
