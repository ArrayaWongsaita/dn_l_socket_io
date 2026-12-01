// server ของบทนี้ให้มาแล้ว: สอง gateway คนละ namespace
import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson40', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class NewsGateway {
  @SubscribeMessage('who')
  onWho() {
    return 'news';
  }
}

@WebSocketGateway({ namespace: 'lesson40/sports', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class SportsGateway {
  @SubscribeMessage('who')
  onWho() {
    return 'sports';
  }
}

@Module({ providers: [NewsGateway, SportsGateway] })
export default class Lesson40Module {}
