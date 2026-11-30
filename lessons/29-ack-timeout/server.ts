import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson29', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson29Gateway {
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

  @SubscribeMessage('slow')
  async slow() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return 'ช้า';
  }
}

@Module({ providers: [Lesson29Gateway] })
export default class Lesson29Module {}
