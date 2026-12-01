// บท 44: เข้าห้องแชทพร้อม ack (ฝั่ง server)
// ฝึก: room:join, ack ของห้อง
// ให้มาแล้ว: middleware อ่านชื่อจาก handshake.auth เก็บใน socket.data (บท 43)
// join เพิ่ม socket เข้าห้อง (บท 36); ค่าที่ handler return คือ ack ของ client (บท 27)
// room:list ตอบรายการห้องของผู้ส่ง event

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, type OnGatewayInit } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

@WebSocketGateway({ namespace: 'lesson44', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class ChatGateway implements OnGatewayInit {
  afterInit(server: Server): void {
    server.use((socket, next) => {
      socket.data.name = socket.handshake.auth.name;
      next();
    });
  }

  // ตัวอย่าง: ตอบห้องของผู้ส่ง event โดยตัดห้องชื่อ socket id ออก
  @SubscribeMessage('room:list')
  onList(@ConnectedSocket() client: Socket) {
    return [...client.rooms].filter((room) => room !== client.id);
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    // ข้อ 1: ให้ผู้ส่ง event เข้าห้อง room แล้วตอบ ack ว่าเข้าสำเร็จ
    // แนวทาง: join เพิ่ม socket เข้าห้อง; ค่าที่ return จาก handler คือคำตอบที่ client รออยู่
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void room;
    void client;
    return { ok: false };
  }
}

@Module({ providers: [ChatGateway] })
export default class Lesson44Module {}
