// บท 11: รับ event ด้วย @SubscribeMessage (ฝั่ง server)
// ฝึก: @SubscribeMessage และ return คำตอบ
// decorator ระบุชื่อ event ที่ method ฟัง
// เมื่อ client ส่ง event ชื่อนั้น Nest จะเรียก method นี้
// ค่าที่ return คือคำตอบ (ack) ของ event ครั้งนั้น

import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson11', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
export class Lesson11Gateway {
  // ตัวอย่าง: รับ event hello แล้วตอบคำทักทาย
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 11';
  }

  // ข้อ 1: ติด @SubscribeMessage ให้ method นี้รับ event ping
  // แนวทาง: ติด decorator บน method ชื่อ event ต้องตรงกับที่ client ส่งทุกตัวอักษร
  ping(): string {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    return 'pong';
  }
}

@Module({ providers: [Lesson11Gateway] })
export default class Lesson11Module {}
