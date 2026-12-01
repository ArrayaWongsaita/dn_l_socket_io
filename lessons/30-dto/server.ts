// บท 30: DTO: กฎของข้อมูลเขียนด้วย zod schema (ฝั่ง server)
// ฝึก: z.object
// DTO คือรูปร่างของข้อมูลที่ gateway รับ: แต่ละ property ต้องเป็นอะไร
// Nest รุ่นใหม่เขียนกฎนั้นเป็น schema ด้วย zod แล้วดึง type ออกจาก schema ด้วย z.infer
// z.object({...}) เขียนกฎของทุก property ไว้ในที่เดียว
import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { z } from 'zod';
import { todo } from '../../kit/todo.ts';

// ตัวอย่าง: ชื่อต้องเป็นข้อความ
export const NameSchema = z.object({ name: z.string() });

// ข้อ 1: เขียนกฎให้ a และ b ของ AddSchema ว่าเป็นตัวเลข
// แนวทาง: z.object รับ object ที่ใส่กฎของแต่ละ property; ตัวที่ตรวจว่าเป็นตัวเลขคือ z.number
// 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
todo(1);
export const AddSchema = z.object({ a: z.any(), b: z.any() });
export type AddDto = z.infer<typeof AddSchema>;

@WebSocketGateway({ namespace: 'lesson30', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson30Gateway {
  @SubscribeMessage('math:add')
  add(@MessageBody() body: AddDto): number {
    return body.a + body.b;
  }
}

@Module({ providers: [Lesson30Gateway] })
export default class Lesson30Module {}
