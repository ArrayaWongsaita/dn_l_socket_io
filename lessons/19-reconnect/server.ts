import { Module } from '@nestjs/common';
import { ConnectedSocket, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson19', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson19Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 19';
  }

  @SubscribeMessage('kick')
  kick(@ConnectedSocket() client: Socket): void {
    client.disconnect();
  }

  // ให้มาแล้ว: ปิด transport ของคนที่ส่ง drop
  @SubscribeMessage('drop')
  drop(@ConnectedSocket() client: Socket): void {
    client.conn.close();
  }
}

@Module({ providers: [Lesson19Gateway] })
export default class Lesson19Module {}
