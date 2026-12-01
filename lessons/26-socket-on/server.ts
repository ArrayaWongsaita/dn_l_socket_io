// บท 26: client ฟัง event ด้วย socket.on (ฝั่ง server)
// ให้มาแล้ว: client.emit ส่ง welcome ให้คนที่เพิ่งต่อ (บท 25)
// บทนี้ฝั่ง server ไม่มีอะไรใหม่: client เป็นคนฟัง event ที่ส่งมานี้

import { Module } from '@nestjs/common';
import { WebSocketGateway, type OnGatewayConnection } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson26', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson26Gateway implements OnGatewayConnection {
  handleConnection(client: Socket): void {
    client.emit('welcome', 'ยินดีต้อนรับ');
  }
}

@Module({ providers: [Lesson26Gateway] })
export default class Lesson26Module {}
