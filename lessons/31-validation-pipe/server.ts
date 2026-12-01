// บท 31: ValidationPipe: ด่านตรวจของ gateway (ฝั่ง server)
// ฝึก: @UsePipes และ ValidationPipe
// DTO เขียนกฎไว้แล้ว แต่ Nest ไม่ตรวจให้เอง
// ValidationPipe อ่านกฎจาก DTO แล้วไม่ยอมให้ข้อมูลที่ผิดผ่านเข้า handler
// @UsePipes ติด pipe นั้นให้ gateway ตรวจทุก handler ใน class

import { Module, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { IsNumber } from 'class-validator';
import { todo } from '../../kit/todo.ts';

// ตัวอย่าง: AddDto บอกว่า a กับ b ต้องเป็นตัวเลข
class AddDto {
  @IsNumber()
  a!: number;

  @IsNumber()
  b!: number;
}

// ข้อ 1: ติด @UsePipes ให้ gateway ตรวจ body ด้วย ValidationPipe ตาม AddDto
// แนวทาง: decorator ของ Nest ที่ใส่ pipe ให้ gateway; ValidationPipe ตรวจ DTO ให้
// 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
todo(1);
@WebSocketGateway({ namespace: 'lesson31', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson31Gateway {
  @SubscribeMessage('math:add')
  add(@MessageBody() body: AddDto): number {
    return body.a + body.b;
  }
}

@Module({ providers: [Lesson31Gateway] })
export default class Lesson31Module {}
