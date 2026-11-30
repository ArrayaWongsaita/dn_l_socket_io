import { Controller, Get, Module } from '@nestjs/common';

// บท 01: HTTP ถามหนึ่งครั้ง ตอบหนึ่งครั้ง (ฝั่ง server: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
//   GET /lesson01/hello   ตอบคำทักทาย         -> { message }
//   GET /lesson01/time    ตอบเวลาของ server   -> { time }
//
// สังเกต: server ตอบได้เมื่อมีคนถามเท่านั้น ถ้า browser ไม่ถาม server ก็ไม่ส่งอะไรมาเอง

@Controller('lesson01')
export class Lesson01Controller {
  @Get('hello')
  hello() {
    return { message: 'สวัสดีจาก server บท 01' };
  }

  @Get('time')
  time() {
    return { time: new Date().toISOString() };
  }
}

@Module({ controllers: [Lesson01Controller] })
export default class Lesson01Module {}
