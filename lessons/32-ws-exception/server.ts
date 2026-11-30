// บท 32: WsException: กฎที่ decorator ตรวจไม่ได้ (ฝั่ง server)
// ฝึก: WsException
// ValidationPipe ตรวจชนิดของข้อมูลตาม DTO ให้แล้ว
// แต่กฎอย่าง "b ต้องไม่เป็น 0" decorator ตรวจไม่ได้
// handler ตรวจเองแล้ว throw new WsException('ข้อความ') ให้ client รู้ว่าผิดอะไร

import { Module, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway, WsException } from '@nestjs/websockets';
import { IsNumber } from 'class-validator';
import { todo } from '../../kit/todo.ts';

// AddDto: a กับ b ต้องเป็นตัวเลข (ValidationPipe ตรวจให้แล้ว)
class AddDto {
  @IsNumber()
  a!: number;

  @IsNumber()
  b!: number;
}

@UsePipes(new ValidationPipe())
@WebSocketGateway({ namespace: 'lesson32', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson32Gateway {
  @SubscribeMessage('math:add')
  add(@MessageBody() body: AddDto): number {
    return body.a + body.b;
  }

  // ตัวอย่าง: math:div หาร 6 ด้วย 3 ได้ 2
  @SubscribeMessage('math:div')
  div(@MessageBody() body: AddDto): number {
    // ข้อ 1: ถ้า b เป็น 0 ให้ client ได้ exception ข้อความ 'หารด้วยศูนย์ไม่ได้'
    // แนวทาง: exception ของ gateway ชื่อ WsException; ตรวจ b แล้วโยนด้วย throw
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    return body.a / body.b;
  }
}

@Module({ providers: [Lesson32Gateway] })
export default class Lesson32Module {}
