// ให้มาแล้ว: @MessageBody ดึงข้อมูลที่ client ส่งมา (บท 24 อธิบาย)
// gateway เก็บโน้ตไว้ใน received และ note:list ส่งรายการกลับไปให้ client
import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

@WebSocketGateway({ namespace: 'lesson23', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson23Gateway {
  received: string[] = [];

  @SubscribeMessage('note:send')
  onNote(@MessageBody() text: string): void {
    this.received.push(text);
  }

  @SubscribeMessage('note:list')
  list(): string[] {
    return this.received;
  }
}

@Module({ providers: [Lesson23Gateway] })
export default class Lesson23Module {}
