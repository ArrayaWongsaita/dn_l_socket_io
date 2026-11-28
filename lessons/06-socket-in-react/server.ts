import { Module } from '@nestjs/common';
import { type OnGatewayConnection, type OnGatewayDisconnect, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

// บท 06: Socket ใน React (ฝั่ง server: ให้มาแล้ว ไฟล์นี้ไม่มีข้อให้ทำ)
//
// gateway นี้นับว่าตอนนี้มีสายต่อเข้ามากี่สาย ด้วย handleConnection / handleDisconnect จากบท 05
// ทุกสายที่ต่อติดจะได้ event 'welcome' หนึ่งครั้งทันที (client.emit: บท 08 ลงลึก)
// event 'online' ตอบกลับเป็นจำนวนสายที่ต่ออยู่ ใช้ดูว่าแท็บเดียวเปิดสายซ้อนกันเกินหนึ่งเส้นหรือเปล่า

@WebSocketGateway({
  namespace: 'lesson06',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson06Gateway implements OnGatewayConnection, OnGatewayDisconnect {
  private online = 0;

  handleConnection(client: Socket): void {
    this.online += 1;
    client.emit('welcome', `ยินดีต้อนรับ ตอนนี้ต่ออยู่ ${this.online} สาย`);
  }

  handleDisconnect(): void {
    this.online -= 1;
  }

  @SubscribeMessage('online')
  countOnline(): number {
    return this.online;
  }
}

@Module({ providers: [Lesson06Gateway] })
export default class Lesson06Module {}
