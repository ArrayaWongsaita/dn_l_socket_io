// บท 43: socket.data และ connect_error (ฝั่ง server)
// ให้มาแล้ว: middleware ตรวจ token (คำตอบของบท 42)
// socket.data คือที่เก็บข้อมูลของสายหนึ่งสาย อยู่จนสายนั้นตัด
// middleware เขียน socket.data.name ไว้ก่อน next() แล้ว handler อ่านทีหลังได้
// whoami ตอบชื่อที่ middleware เก็บไว้ใน client.data.name

import { Module } from '@nestjs/common';
import { ConnectedSocket, SubscribeMessage, WebSocketGateway, type OnGatewayInit } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson43', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson43Gateway implements OnGatewayInit {
  afterInit(server: Server): void {
    server.use((socket, next) => {
      if (socket.handshake.auth.token !== 'secret') return next(new Error('ไม่มีสิทธิ์'));
      socket.data.name = socket.handshake.auth.name;
      next();
    });
  }

  @SubscribeMessage('whoami')
  onWhoami(@ConnectedSocket() client: Socket) {
    return client.data.name;
  }
}

@Module({ providers: [Lesson43Gateway] })
export default class Lesson43Module {}
