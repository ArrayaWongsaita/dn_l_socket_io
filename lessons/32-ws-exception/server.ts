// บท 32: WsException: กฎที่ schema กลางตรวจไม่ได้ (ฝั่ง server)
// ฝึก: WsException
// schema ตรวจรูปร่างของข้อมูลให้แล้ว: a กับ b เป็นตัวเลขทั้งคู่ (add ก็ใช้ schema นี้)
// แต่กฎ "b ต้องไม่เป็น 0" เป็นกฎของ div เท่านั้น schema กลางตรวจให้ไม่ได้
// handler ตรวจเองแล้ว throw new WsException('ข้อความ') ให้ client รู้ว่าผิดอะไร

import { Module, StandardSchemaValidationPipe, UsePipes } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway, WsException } from '@nestjs/websockets';
import { z } from 'zod';
import { todo } from '../../kit/todo.ts';

// AddSchema: a กับ b ต้องเป็นตัวเลข (StandardSchemaValidationPipe ตรวจให้แล้ว)
const AddSchema = z.object({ a: z.number(), b: z.number() });
type AddDto = z.infer<typeof AddSchema>;

@UsePipes(new StandardSchemaValidationPipe())
@WebSocketGateway({ namespace: 'lesson32', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson32Gateway {
  @SubscribeMessage('math:add')
  add(@MessageBody({ schema: AddSchema }) body: AddDto): number {
    return body.a + body.b;
  }

  // ตัวอย่าง: math:div หาร 6 ด้วย 3 ได้ 2
  @SubscribeMessage('math:div')
  div(@MessageBody({ schema: AddSchema }) body: AddDto): number {
    // ข้อ 1: ถ้า b เป็น 0 ให้ client ได้ exception ข้อความ 'หารด้วยศูนย์ไม่ได้'
    // แนวทาง: exception ของ gateway ชื่อ WsException; ตรวจ b แล้วโยนด้วย throw
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    return body.a / body.b;
  }
}

@Module({ providers: [Lesson32Gateway] })
export default class Lesson32Module {}
