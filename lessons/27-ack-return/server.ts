// บท 27: ack: server ตอบด้วย return (ฝั่ง server)
// ฝึก: return เป็นคำตอบของคำถามนั้น
// client ส่ง event แล้วรอคำตอบ
// ค่าที่ return จาก handler จะกลับไปยัง client ที่ถามมา
// คำตอบของคำถามนั้นเรียกว่า ack

import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson27', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson27Gateway {
  // ตัวอย่าง: ตอบด้วยเลขสองเท่าของค่าที่รับมา
  @SubscribeMessage('math:double')
  double(@MessageBody() n: number): number {
    return n * 2;
  }

  @SubscribeMessage('math:add')
  add(@MessageBody() body: { a: number; b: number }) {
    // ข้อ 1: ตอบ math:add ด้วยผลบวกของ a กับ b
    // แนวทาง: ค่าที่ return จาก handler จะกลับไปเป็นคำตอบของ client ที่ถามมา
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void body;
    return 0;
  }
}

@Module({ providers: [Lesson27Gateway] })
export default class Lesson27Module {}
