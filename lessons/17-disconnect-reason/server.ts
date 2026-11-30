import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson17', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson17Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 17';
  }
}

@Module({ providers: [Lesson17Gateway] })
export default class Lesson17Module {}
