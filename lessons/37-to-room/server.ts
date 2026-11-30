// บท 37: ส่งเข้าห้อง (ฝั่ง server)
// ฝึก: server.to(room).emit
// to เลือกห้องตามชื่อ
// emit ส่ง event ไปยังทุก socket ในห้องนั้น
// คนส่งได้รับด้วยถ้าอยู่ในห้องนั้น

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson37', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson37Gateway {
  @WebSocketServer() server!: Namespace;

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
    client.join(room);
    // ตัวอย่าง: แจ้ง joined ให้ทุกคนในห้องที่เพิ่งเข้า
    this.server.to(room).emit('joined', room);
  }

  @SubscribeMessage('say')
  onSay(@MessageBody() body: { room: string; text: string }) {
    // ข้อ 1: ส่งข้อความด้วย event say ให้ทุกคนในห้องที่ระบุ
    // แนวทาง: to(room) เลือกห้อง แล้ว emit ต่อ
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void body;
  }
}

@Module({ providers: [Lesson37Gateway] })
export default class Lesson37Module {}
