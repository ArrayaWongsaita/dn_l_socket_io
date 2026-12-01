// บท 49: ใครอยู่ในห้อง (ฝั่ง server)
// ฝึก: server.in(room).fetchSockets()
// ให้มาแล้ว: room:join (บท 44) และชื่อจาก handshake.auth.name (บท 43)
// แต่ละ socket เก็บชื่อของตัวเองไว้ใน socket.data.name
// ห้องหนึ่งมีหลาย socket; server ถามได้ว่าห้องนั้นมี socket ไหนอยู่บ้าง
// ตัวอย่าง: room:count นับ socket ทุกตัวที่ต่ออยู่

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson49', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Namespace;

  handleConnection(client: Socket): void {
    client.data.name = client.handshake.auth.name;
  }

  // ตัวอย่าง: นับ socket ทุกตัวที่ต่ออยู่ (ไม่แยกห้อง)
  @SubscribeMessage('room:count')
  async count() {
    return (await this.server.fetchSockets()).length;
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('room:members')
  async members(@MessageBody() room: string) {
    // ข้อ 1: คืนชื่อของทุกคนที่อยู่ในห้อง room
    // แนวทาง: in(room) เลือกห้อง; fetchSockets คืน socket ทุกตัวในห้อง (ต้อง await)
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void room;
    return [];
  }
}

@Module({ providers: [ChatGateway] })
export default class Lesson49Module {}
