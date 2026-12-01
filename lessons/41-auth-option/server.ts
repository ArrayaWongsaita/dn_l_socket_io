// บท 41: ส่งชื่อไปกับ handshake (ฝั่ง server)
// ให้มาแล้ว: อ่านชื่อที่ client ส่งมากับ handshake ที่ client.handshake.auth
// handleConnection เก็บชื่อของแต่ละสายไว้ใน names ตาม id ของสาย
// whoami ตอบชื่อที่เก็บไว้ของสายที่ถาม; สายที่ไม่ได้ส่งชื่อมาตอบ '(ไม่มีชื่อ)'

import { Module } from '@nestjs/common';
import { ConnectedSocket, SubscribeMessage, WebSocketGateway, type OnGatewayConnection } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson41', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson41Gateway implements OnGatewayConnection {
  names = new Map<string, string>();

  handleConnection(client: Socket): void {
    this.names.set(client.id, client.handshake.auth.name);
  }

  @SubscribeMessage('whoami')
  whoami(@ConnectedSocket() client: Socket): string {
    return this.names.get(client.id) ?? '(ไม่มีชื่อ)';
  }
}

@Module({ providers: [Lesson41Gateway] })
export default class Lesson41Module {}
