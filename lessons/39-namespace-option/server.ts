// บท 38: แยกช่องด้วย namespace (ฝั่ง server)
// ฝึก: namespace option ของ @WebSocketGateway
// @WebSocketGateway({ namespace: 'lesson38' }) เปิดช่องหนึ่งช่อง
// gateway หลายตัวใน module เดียวกันเปิดหลายช่องได้ ถ้า namespace ต่างกัน
// แต่ละช่องมี event แยกกัน client เห็นแค่ event ของช่องที่ต่อ

import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

// ตัวอย่าง: ช่อง news ของบทนี้
@WebSocketGateway({ namespace: 'lesson38', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class NewsGateway {
  @SubscribeMessage('who')
  onWho() {
    return 'news';
  }
}

// ข้อ 1: ให้ SportsGateway เปิดช่อง lesson38/sports (cors ตาม NewsGateway)
// แนวทาง: @WebSocketGateway รับ option namespace; ชื่อช่องใหม่ต่อจากชื่อเดิมด้วย / แล้วตามด้วยชื่อช่อง
@WebSocketGateway({ namespace: 'lesson38/sports', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class SportsGateway {
  @SubscribeMessage('who')
  onWho() {
    return 'sports';
  }
}

@Module({ providers: [NewsGateway, SportsGateway] })
export default class Lesson38Module {}
