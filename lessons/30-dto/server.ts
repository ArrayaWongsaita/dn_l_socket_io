// บท 30: DTO: กฎของข้อมูลเขียนเป็นคลาส (ฝั่ง server)
// ฝึก: class-validator decorators
// DTO คือคลาสที่บอกว่าข้อมูลที่รับมาควรมีหน้าตาอย่างไร
// decorator ติดบน property เพื่อเขียนกฎ เช่น ต้องเป็นตัวเลข
// validate() ตรวจ object ตามกฎที่เขียนไว้
import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { IsNumber, IsString } from 'class-validator';
import { todo } from '../../kit/todo.ts';

// ตัวอย่าง: ชื่อต้องเป็นข้อความ
export class NameDto {
  @IsString()
  name!: string;
}

// ข้อ 1: เขียนกฎให้ a และ b ของ AddDto ว่าเป็นตัวเลข
// แนวทาง: decorator ของ class-validator ติดบน property; ตัวที่ตรวจว่าเป็นตัวเลขคือ IsNumber
// 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
todo(1);
export class AddDto {
  a!: number;
  b!: number;
}

@WebSocketGateway({ namespace: 'lesson30', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson30Gateway {
  @SubscribeMessage('math:add')
  add(@MessageBody() body: AddDto): number {
    return body.a + body.b;
  }
}

@Module({ providers: [Lesson30Gateway] })
export default class Lesson30Module {}
