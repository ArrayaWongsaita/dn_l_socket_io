import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson14', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
export class Lesson14Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 14';
  }

  @SubscribeMessage('ping')
  ping(): string {
    return 'pong';
  }
}

@Module({ providers: [Lesson14Gateway] })
export default class Lesson14Module {}
