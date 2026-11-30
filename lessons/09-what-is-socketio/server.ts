// ฝั่ง server ให้มาแล้ว บท 10 จะเขียนเอง
import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

const cors = { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' };

@WebSocketGateway({ namespace: 'lesson09', cors })
export class Lesson09Gateway {
  @SubscribeMessage('hello')
  hello() {
    return 'สวัสดีจาก server บท 09';
  }
}

@Module({ providers: [Lesson09Gateway] })
export default class Lesson09Module {}
