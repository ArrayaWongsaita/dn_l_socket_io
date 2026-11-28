import { Module } from '@nestjs/common';
import { ConnectedSocket, type OnGatewayConnection, type OnGatewayDisconnect, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

// บท 05: เชื่อมต่อ ตัดการเชื่อมต่อ และ reconnect (ฝั่ง server)
//
// ฝึก: OnGatewayConnection (handleConnection), OnGatewayDisconnect (handleDisconnect), client.id, reason
//
// gateway ที่ implements สอง interface นี้ จะถูก Nest เรียกเองทุกครั้งที่มี socket ต่อเข้ามาหรือหลุดออกไป
// แต่ละ socket มี client.id ของตัวเอง (ต่อใหม่ทุกครั้งได้ id ใหม่)
// ตอนหลุด Nest ส่ง reason มาด้วย เช่น 'client namespace disconnect' (client ตัดเอง),
// 'server namespace disconnect' (server ตัด), 'transport close' (สายขาด)
// gateway นี้จำว่าใครต่ออยู่ (online) และใครหลุดไปด้วยเหตุผลอะไร (left)
//
// ตัวอย่าง: event 'kick-me' ให้ server ตัดสายของคนที่ส่งมา (เขียนเสร็จแล้ว)
//   @SubscribeMessage('kick-me')
//   kickMe(@ConnectedSocket() client: Socket): void { client.disconnect(); }
// (@ConnectedSocket() ให้ Nest ส่ง socket ของคนที่ส่ง event มาให้ method)

export type Left = { id: string; reason: string };
export type Status = { online: string[]; left: Left[] };

@WebSocketGateway({
  namespace: 'lesson05',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson05Gateway implements OnGatewayConnection, OnGatewayDisconnect {
  readonly online = new Set<string>(); // id ของ socket ที่ต่ออยู่ตอนนี้
  readonly left: Left[] = []; // socket ที่หลุดไปแล้ว พร้อมเหตุผล

  @SubscribeMessage('kick-me')
  kickMe(@ConnectedSocket() client: Socket): void {
    client.disconnect();
  }

  // ให้หน้าเว็บถามได้ว่าตอนนี้ server เห็นใครบ้าง
  @SubscribeMessage('status')
  status(): Status {
    return { online: [...this.online], left: this.left.slice(-5) };
  }

  // ข้อ 1: ทุกครั้งที่มี socket ต่อเข้ามา ให้จำ id ของมันไว้ใน online
  // แนวทาง: Nest เรียก method นี้ให้เอง และส่ง socket ที่เพิ่งต่อมาให้เป็น client; id อยู่ที่ client.id ส่วน online เป็น Set
  handleConnection(client: Socket): void {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void client;
  }

  // ข้อ 2: ทุกครั้งที่ socket หลุด ให้เอา id ของมันออกจาก online แล้วเพิ่ม { id, reason } ต่อท้าย left
  // แนวทาง: Nest เรียก method นี้ให้เองตอนหลุด โดยส่ง reason มาเป็นตัวที่สอง; Set มี method สำหรับลบ ส่วน array ต่อท้ายด้วย push
  handleDisconnect(client: Socket, reason: string): void {
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    void client;
    void reason;
  }
}

@Module({ providers: [Lesson05Gateway] })
export default class Lesson05Module {}
