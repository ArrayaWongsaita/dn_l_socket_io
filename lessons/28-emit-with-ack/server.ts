import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson28', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson28Gateway {
  @SubscribeMessage('math:double')
  double(@MessageBody() n: number): number {
    return n * 2;
  }

  @SubscribeMessage('math:add')
  add(@MessageBody() body: { a: number; b: number }) {
    return body.a + body.b;
  }

  @SubscribeMessage('ping')
  ping() {
    return 'pong';
  }
}

@Module({ providers: [Lesson28Gateway] })
export default class Lesson28Module {}
