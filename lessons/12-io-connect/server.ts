import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson12', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
export class Lesson12Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 12';
  }

  @SubscribeMessage('ping')
  ping(): string {
    return 'pong';
  }
}

@Module({ providers: [Lesson12Gateway] })
export default class Lesson12Module {}
