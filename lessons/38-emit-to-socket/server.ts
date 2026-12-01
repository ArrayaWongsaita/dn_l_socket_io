// บท 38: ส่งหาคนเดียวด้วย socket id (ฝั่ง server)
// ฝึก: server.to(socketId).emit
// socket ทุกตัวมีห้องของตัวเองที่ชื่อเท่ากับ socket.id
// to(id) จึงเลือก socket ตัวเดียว emit ส่งถึงตัวนั้นตัวเดียว
// คนอื่นที่ต่ออยู่ไม่ได้รับ

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson38', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson38Gateway {
  @WebSocketServer() server!: Namespace;

  // ตัวอย่าง: ส่ง hello กลับหาคนที่ถามด้วย id ของตัวเอง
  @SubscribeMessage('hello')
  onHello(@ConnectedSocket() client: Socket) {
    this.server.to(client.id).emit('hello', `สวัสดี ${client.id}`);
  }

  @SubscribeMessage('dm')
  onDm(@MessageBody() body: { to: string; text: string }, @ConnectedSocket() client: Socket) {
    // ข้อ 1: ส่งข้อความด้วย event dm ให้ socket ที่มี id ตรงกับ body.to ตัวเดียว
    // แนวทาง: to(id) เลือก socket ตัวเดียว แล้ว emit ต่อ ส่งไปเป็น { from, text }
    this.server.to(body.to).emit('dm', { from: client.id, text: body.text });
  }
}

@Module({ providers: [Lesson38Gateway] })
export default class Lesson38Module {}
