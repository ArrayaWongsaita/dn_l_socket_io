import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson20', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson20Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 20';
  }
}

@Module({ providers: [Lesson20Gateway] })
export default class Lesson20Module {}
