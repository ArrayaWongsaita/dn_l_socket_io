import { Body, Controller, Get, Injectable, Module, Post } from '@nestjs/common';

// บท 01: HTTP กับ polling (ฝั่ง server: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// "กระดานประกาศ" อันเดียวที่ทุกคนเห็นร่วมกัน:
//   GET  /lesson01/notice   ขอดูประกาศล่าสุด  -> { text, version }
//   POST /lesson01/notice   เขียนประกาศใหม่   body { text } -> { text, version }  (version เพิ่มทีละ 1)
//   GET  /lesson01/stats    สถิติ: GET /notice มาแล้วกี่ครั้ง และประกาศเปลี่ยนไปกี่ครั้ง
//
// สังเกต: server "ตอบ" ได้อย่างเดียว ไม่มีทางส่งประกาศใหม่ไปหา browser เองได้
// browser ต้องเป็นฝ่ายถามซ้ำเรื่อยๆ ว่า "มีอะไรใหม่ไหม" (นั่นคือ polling)

export type Notice = { text: string; version: number };
export type Stats = { requests: number; changes: number };

@Injectable()
export class NoticeBoard {
  notice: Notice = { text: 'ยังไม่มีประกาศ', version: 0 };
  requests = 0;
}

@Controller('lesson01')
export class Lesson01Controller {
  constructor(private readonly board: NoticeBoard) {}

  @Get('notice')
  read(): Notice {
    this.board.requests++;
    return this.board.notice;
  }

  @Post('notice')
  write(@Body() body: { text?: unknown }): Notice {
    const text = typeof body?.text === 'string' && body.text.trim() ? body.text.trim() : '(ว่าง)';
    this.board.notice = { text, version: this.board.notice.version + 1 };
    return this.board.notice;
  }

  @Get('stats')
  stats(): Stats {
    return { requests: this.board.requests, changes: this.board.notice.version };
  }
}

@Module({ controllers: [Lesson01Controller], providers: [NoticeBoard] })
export default class Lesson01Module {}
