// บท 36: เข้าห้องและออกจากห้อง (ฝั่ง server)
// ฝึก: client.join, client.leave
// client คือ socket ของผู้ส่ง event
// join เพิ่ม socket นี้เข้าห้องตามชื่อที่ระบุ
// leave เอา socket นี้ออกจากห้องนั้น

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson36', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson36Gateway {
  // ตัวอย่าง: ดูห้องของ client โดยตัดห้องชื่อ socket id ออก
  @SubscribeMessage('rooms')
  onRooms(@ConnectedSocket() client: Socket) {
    return [...client.rooms].filter((room) => room !== client.id);
  }

  @SubscribeMessage('leave')
  onLeave(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.leave(room);
  }

  @SubscribeMessage('join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    // ข้อ 1: ให้ผู้ส่ง event เข้าห้องตามชื่อที่ส่งมา
    // แนวทาง: join รับชื่อห้อง; ผู้ส่ง event เข้าห้องนั้น
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void room;
  }
}

@Module({ providers: [Lesson36Gateway] })
export default class Lesson36Module {}
