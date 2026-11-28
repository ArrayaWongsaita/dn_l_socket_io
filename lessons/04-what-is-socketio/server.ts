import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { todo } from '../../kit/todo.ts';

// บท 04: Socket.IO คืออะไร (ฝั่ง server)
//
// ฝึก: @WebSocketGateway, @SubscribeMessage
//
// gateway คือ class ที่รับ event ของ Socket.IO คล้าย controller ที่รับ request ของ HTTP
// namespace 'lesson04' เป็นส่วนหนึ่งของที่อยู่: client ต่อมาที่ <url ของ server>/lesson04
// แต่ละ method รับ event หนึ่งชื่อ (ชื่อ event คือ string ที่ตั้งเอง เหมือน path ของ HTTP)
// ค่าที่ method return จะถูกส่งกลับไปเป็นคำตอบให้ฝั่งที่ส่งมา (บท 09 จะลงลึกเรื่องนี้)
//
// ตัวอย่าง: event 'hello' ตอบกลับด้วยคำทักทาย (เขียนเสร็จแล้ว ใช้เป็นแบบให้ข้อ 1)
//   @SubscribeMessage('hello')
//   hello(): string { return 'สวัสดีจาก server บท 04'; }

@WebSocketGateway({
  namespace: 'lesson04',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson04Gateway {
  @SubscribeMessage('hello')
  hello(): string {
    return 'สวัสดีจาก server บท 04';
  }

  // ข้อ 1: ให้ gateway รับ event ชื่อ 'ping' แล้วตอบกลับด้วยคำว่า 'pong'
  // แนวทาง: ติด decorator แบบเดียวกับ hello ด้านบนให้ method นี้ (ชื่อ event ต้องตรงกับที่ client ส่งทุกตัวอักษร) แล้ว return คำตอบ
  ping(): string {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    return '';
  }
}

// gateway ต้องอยู่ใน providers ของ module ไม่อย่างนั้น Nest จะไม่สร้างมัน และ namespace lesson04 จะไม่มีอยู่จริง
@Module({ providers: [Lesson04Gateway] })
export default class Lesson04Module {}
