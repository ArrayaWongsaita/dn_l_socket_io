import { Logger, Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

// บท 11: ทุกคน / ทุกคนยกเว้นฉัน (ฝั่ง server)
//
// ฝึก: @WebSocketServer(), server.emit, client.broadcast.emit
//
// บท 08 ส่งหาคนเดียวด้วย client.emit: ถึงเฉพาะ socket ที่ส่งมา
// ส่งหาทุกคนต้องใช้ตัว server ของ namespace นี้: ขอด้วย @WebSocketServer() ที่ property แล้ว this.server.emit ถึงทุก socket ใน namespace รวมคนส่งด้วย
// ส่งหาทุกคนยกเว้นคนส่ง: client.broadcast.emit (ไม่ต้องวนลูปเองแบบ wss.clients ในบท 03)
// gateway นี้มี namespace 'lesson11' ตัวที่ได้จึงเป็น Namespace: ถึงเฉพาะคนที่ต่อ /lesson11 ไม่ใช่ทุกบท
//
// ตัวอย่าง: ตอบกลับคนส่งคนเดียว ทาง event 'shout:echo' (เขียนเสร็จแล้ว)
//   echo(client, shout) { client.emit('shout:echo', shout); }

export type Shout = { from: string; text: string };

// รับ body อะไรมาก็ได้ แต่ยอมเฉพาะ { text: string } ที่ไม่ว่าง (ข้อมูลจาก client เชื่อไม่ได้ แบบบท 07)
export function toShout(from: string, body: unknown): Shout | null {
  const raw = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
  const text = typeof raw === 'string' ? raw.trim().slice(0, 100) : '';
  return text ? { from, text } : null;
}

@WebSocketGateway({
  namespace: 'lesson11',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson11Gateway {
  private readonly logger = new Logger('Lesson11');

  // ข้อ 1 ต้องติด @WebSocketServer() ที่นี่ ไม่อย่างนั้น Nest ไม่ใส่ค่าให้ (this.server เป็น undefined)
  server!: Namespace;

  // client ส่ง 'shout' { text } มา: ส่งต่อสามแบบ ถึงคนส่งคนเดียว, ถึงทุกคน, ถึงทุกคนยกเว้นคนส่ง
  @SubscribeMessage('shout')
  onShout(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): void {
    const shout = toShout(client.id, body);
    if (!shout) return;
    this.logger.log(`${client.id} ตะโกน: "${shout.text}"`);
    this.echo(client, shout);
    this.toOthers(client, shout);
    this.toEveryone(shout);
  }

  echo(client: Socket, shout: Shout): void {
    client.emit('shout:echo', shout);
  }

  // ข้อ 1: ติด @WebSocketServer() ที่ property server ด้านบน แล้วส่ง shout หาทุกคนใน namespace (รวมคนส่ง) ทาง event 'shout:all'
  // แนวทาง: ตัวอย่าง echo ส่งผ่าน client (ถึงคนเดียว) ข้อนี้ส่งผ่าน this.server แทน
  toEveryone(shout: Shout): void {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void shout;
  }

  // ข้อ 2: ส่ง shout หาทุกคนใน namespace ยกเว้นคนส่ง (client) ทาง event 'shout:others'
  // แนวทาง: ไม่ต้องวนลูปเอง: socket ของคนส่งมีตัวช่วย broadcast ที่ข้ามตัวเองให้
  toOthers(client: Socket, shout: Shout): void {
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    void client;
    void shout;
  }
}

@Module({ providers: [Lesson11Gateway] })
export default class Lesson11Module {}
