import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson13', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
export class Lesson13Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 13';
  }

  @SubscribeMessage('ping')
  ping(): string {
    return 'pong';
  }
}

@Module({ providers: [Lesson13Gateway] })
export default class Lesson13Module {}
