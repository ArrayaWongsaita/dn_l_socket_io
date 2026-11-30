// บท 16: server รู้ว่าใครออก (ฝั่ง server)
// ฝึก: handleDisconnect, OnGatewayDisconnect
// Nest เรียก handleDisconnect เมื่อสายหลุดหรือปิด
// OnGatewayDisconnect ระบุว่า gateway มีเมธอดนี้
// client.id คือรหัสของสายที่ออก

import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway, type OnGatewayConnection, type OnGatewayDisconnect } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

const gatewayOptions = { namespace: 'lesson16', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } };

@WebSocketGateway(gatewayOptions)
class ConnectionExampleGateway implements OnGatewayConnection, OnGatewayDisconnect {
  handleConnection(client: Socket): void {
    console.log('client.id ได้:', client.id);
  }
  // ตัวอย่าง: พิมพ์ id ของสายที่ออก
  handleDisconnect(client: Socket): void {
    console.log('handleDisconnect ได้:', client.id);
  }
}

@WebSocketGateway(gatewayOptions)
export class Lesson16Gateway implements OnGatewayConnection, OnGatewayDisconnect {
  ids = new Set<string>();
  @SubscribeMessage('who')
  who(): number { return this.ids.size; }
  @SubscribeMessage('ids')
  listIds(): string[] { return [...this.ids]; }
  handleConnection(client: Socket): void {
    this.ids.add(client.id);
  }
  handleDisconnect(client: Socket): void {
    // ข้อ 1: ลบรหัสของสายที่ออกจาก ids
    // แนวทาง: Nest เรียก handleDisconnect เมื่อสายหลุดหรือปิด ให้เอา id ที่เก็บไว้ตอนต่อออก
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
  }
}

@Module({ providers: [ConnectionExampleGateway, Lesson16Gateway] })
export default class Lesson16Module {}
