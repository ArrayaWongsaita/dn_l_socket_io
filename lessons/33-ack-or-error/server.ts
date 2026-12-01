// บท 33: client รอทั้ง ack และ error (ฝั่ง server)
// ให้มาแล้ว: gateway ที่ throw WsException เมื่อหารด้วยศูนย์ (บท 32)
// บทนี้ฝั่ง server ไม่มีอะไรใหม่: client ต้องรับทั้ง ack และ event exception

import { Module, StandardSchemaValidationPipe, UsePipes } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway, WsException } from '@nestjs/websockets';
import { z } from 'zod';

const DivSchema = z.object({ a: z.number(), b: z.number() });
type DivDto = z.infer<typeof DivSchema>;

@UsePipes(new StandardSchemaValidationPipe())
@WebSocketGateway({ namespace: 'lesson33', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson33Gateway {
  @SubscribeMessage('math:div')
  div(@MessageBody({ schema: DivSchema }) body: DivDto): number {
    if (body.b === 0) throw new WsException('หารด้วยศูนย์ไม่ได้');
    return body.a / body.b;
  }
}

@Module({ providers: [Lesson33Gateway] })
export default class Lesson33Module {}
