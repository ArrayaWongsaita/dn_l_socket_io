// บท 24: server แกะข้อมูลด้วย @MessageBody (ฝั่ง server)
// ฝึก: @MessageBody
// client ส่งข้อมูลมาพร้อมชื่อ event
// @MessageBody อ่านข้อมูลนั้นมาใส่ parameter ของ handler
// handler จึงเอาข้อความไปใช้ต่อได้
import { Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson24', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson24Gateway {
  received: string[] = [];

  // ตัวอย่าง: อ่านข้อความที่ client ส่งมาแล้วส่งกลับ
  @SubscribeMessage('note:preview')
  preview(@MessageBody() text: string): string {
    return text;
  }

  // ข้อ 1: เพิ่ม decorator หน้า parameter text ของ onNote เพื่อรับข้อความจาก client
  // แนวทาง: decorator ที่ดึงข้อมูลที่ client ส่งมาใส่ parameter
  @SubscribeMessage('note:send')
  onNote(text: string): void {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    this.received.push(typeof text === 'string' ? text : '(ไม่ใช่ข้อความ)');
  }

  @SubscribeMessage('note:list')
  list(): string[] {
    return this.received;
  }
}

@Module({ providers: [Lesson24Gateway] })
export default class Lesson24Module {}
