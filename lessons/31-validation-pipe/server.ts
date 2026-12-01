// บท 31: StandardSchemaValidationPipe: ด่านตรวจของ gateway (ฝั่ง server)
// ฝึก: @UsePipes และ StandardSchemaValidationPipe
// schema เขียนกฎไว้แล้ว แต่ Nest ไม่ตรวจให้เอง
// StandardSchemaValidationPipe อ่าน schema ที่ติดมากับ @MessageBody({ schema }) แล้วไม่ยอมให้ข้อมูลที่ผิดผ่านเข้า handler
// @UsePipes ติด pipe นั้นให้ gateway ตรวจทุก handler ใน class

import { Module, StandardSchemaValidationPipe, UsePipes } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { z } from 'zod';
import { todo } from '../../kit/todo.ts';

// ตัวอย่าง: AddSchema บอกว่า a กับ b ต้องเป็นตัวเลข
const AddSchema = z.object({ a: z.number(), b: z.number() });
type AddDto = z.infer<typeof AddSchema>;

// ข้อ 1: ติด @UsePipes ให้ gateway ตรวจ body ด้วย StandardSchemaValidationPipe ตาม AddSchema
// แนวทาง: decorator ของ Nest ที่ใส่ pipe ให้ gateway; pipe ที่อ่าน schema ได้คือ StandardSchemaValidationPipe
// 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
todo(1);
@WebSocketGateway({ namespace: 'lesson31', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson31Gateway {
  @SubscribeMessage('math:add')
  add(@MessageBody({ schema: AddSchema }) body: AddDto): number {
    return body.a + body.b;
  }
}

@Module({ providers: [Lesson31Gateway] })
export default class Lesson31Module {}
