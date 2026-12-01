import { Module } from '@nestjs/common';
import { ConnectedSocket, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson21', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson21Gateway {
  @SubscribeMessage('shout')
  shout(@ConnectedSocket() client: Socket): void {
    client.emit('announce', 'ข่าวใหม่');
  }
}

@Module({ providers: [Lesson21Gateway] })
export default class Lesson21Module {}
