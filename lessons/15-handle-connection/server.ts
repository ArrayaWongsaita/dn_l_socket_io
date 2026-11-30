// บท 15: server รู้ว่าใครเข้า (ฝั่ง server)
// ฝึก: handleConnection, OnGatewayConnection
// Nest เรียก handleConnection เมื่อ socket ต่อเข้า gateway
// OnGatewayConnection ระบุว่า gateway มีเมธอดนี้
// client.id คือรหัสของ socket ที่เพิ่งต่อ

import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway, type OnGatewayConnection } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

const gatewayOptions = { namespace: 'lesson15', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } };

// ตัวอย่าง: พิมพ์ id ของสายที่เพิ่งต่อ
@WebSocketGateway(gatewayOptions)
class ConnectionExampleGateway implements OnGatewayConnection {
  handleConnection(client: Socket): void {
    console.log('client.id ได้:', client.id);
  }
}

@WebSocketGateway(gatewayOptions)
export class Lesson15Gateway implements OnGatewayConnection {
  ids = new Set<string>();
  @SubscribeMessage('who')
  who(): number { return this.ids.size; }
  @SubscribeMessage('ids')
  listIds(): string[] { return [...this.ids]; }

  handleConnection(client: Socket): void {
    // ข้อ 1: เก็บรหัสของสายที่เพิ่งต่อไว้ใน ids
    // แนวทาง: Nest เรียก handleConnection ทุกครั้งที่มีคนต่อเข้ามา ให้ดูรหัสของสายนั้นจาก client.id
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
  }
}

@Module({ providers: [ConnectionExampleGateway, Lesson15Gateway] })
export default class Lesson15Module {}
