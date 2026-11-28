import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, type OnGatewayConnection, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

// บท 08: Server ส่งหา Client (ฝั่ง server)
//
// ฝึก: client.emit, handleConnection (OnGatewayConnection)
//
// ใน gateway ตัว client (socket ของแท็บหนึ่ง) มี emit ของมันเอง: client.emit(ชื่อ event, ข้อมูล)
// ส่งไปหาแท็บนั้นแท็บเดียว แท็บอื่นที่ต่ออยู่ไม่ได้อะไรเลย (ส่งหาทุกคนคือบท 11)
// server ส่งได้เมื่อไหร่ก็ได้: ทันทีที่ต่อติด (ใน handleConnection) หรือตอบ event ที่ client ส่งมา
// บทนี้ส่งด้วย emit เท่านั้น ไม่ return ค่าจาก handler (return คือ acknowledgement: บท 09)
//
// ตัวอย่าง: event 'whoami' ตอบกลับไปที่คนถามด้วย event 'whoami:reply' (เขียนเสร็จแล้ว)
//   @SubscribeMessage('whoami')
//   whoami(@ConnectedSocket() client: Socket): void { client.emit('whoami:reply', { id: client.id }); }

export type Welcome = { id: string; text: string };
export type HelloReply = { text: string };

// ข้อมูลของ welcome สำหรับ socket หนึ่งตัว (ให้มาแล้ว)
export function welcomeFor(id: string): Welcome {
  return { id, text: 'ยินดีต้อนรับสู่บท 08' };
}

// คำตอบของ hello: อ่าน name จาก body อย่างระวังแบบบท 07 (body เสียก็ไม่พัง) (ให้มาแล้ว)
export function replyTo(body: unknown): HelloReply {
  const raw = typeof body === 'object' && body !== null ? (body as { name?: unknown }).name : undefined;
  const name = typeof raw === 'string' && raw.trim() ? raw.trim().slice(0, 40) : 'ใครก็ไม่รู้';
  return { text: `สวัสดี ${name} จาก server` };
}

@WebSocketGateway({
  namespace: 'lesson08',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson08Gateway implements OnGatewayConnection {
  @SubscribeMessage('whoami')
  whoami(@ConnectedSocket() client: Socket): void {
    client.emit('whoami:reply', { id: client.id });
  }

  // ข้อ 1: ทุกครั้งที่มี socket ต่อเข้ามา ให้ส่ง event 'welcome' หา socket นั้นตัวเดียว พร้อมข้อมูล welcomeFor(id ของมัน)
  // แนวทาง: Nest เรียก handleConnection ให้เองและส่ง socket ที่เพิ่งต่อมาเป็น client (บท 05); ส่งด้วย emit ของ client แบบตัวอย่าง whoami
  handleConnection(client: Socket): void {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
  }

  // ข้อ 2: ให้ method นี้รับ event 'hello' แล้วตอบกลับเฉพาะคนที่ส่งมา ด้วย event 'hello:reply' และข้อมูล replyTo(body)
  // แนวทาง: ติด @SubscribeMessage ที่ method, @MessageBody() หน้า body, @ConnectedSocket() หน้า client (บท 07) แล้วส่งด้วย emit ของ client ไม่ใช่ return
  sayHello(body: unknown, client: Socket): void {
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    void body;
    void client;
  }
}

@Module({ providers: [Lesson08Gateway] })
export default class Lesson08Module {}
