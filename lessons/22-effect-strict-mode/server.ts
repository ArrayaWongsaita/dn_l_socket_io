import { Module } from '@nestjs/common';
import { ConnectedSocket, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson22', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson22Gateway {
  @SubscribeMessage('shout')
  shout(@ConnectedSocket() client: Socket): void {
    client.emit('announce', 'ข่าวใหม่');
  }
}

@Module({ providers: [Lesson22Gateway] })
export default class Lesson22Module {}
