// บท 42: ด่านตรวจตอนต่อ: server.use (ฝั่ง server)
// ฝึก: server.use, next(error)
// server.use ลงทะเบียน middleware ที่รันก่อนสายจะต่อเสร็จ
// เรียก next() เพื่อให้ผ่าน หรือ next(new Error(...)) เพื่อไม่ให้ผ่าน
// สายที่ไม่ผ่านจะได้ event connect_error แทน connect
// ให้มาแล้ว: implements OnGatewayInit และ Nest เรียก afterInit(server) ให้

import { Module } from '@nestjs/common';
import { WebSocketGateway, type OnGatewayInit } from '@nestjs/websockets';
import type { Server } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson42', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class Lesson42Gateway implements OnGatewayInit {
  afterInit(server: Server): void {
    // ตัวอย่าง: middleware ที่พิมพ์ว่า id ของสายมีค่า แล้วผ่านเสมอ
    server.use((socket, next) => {
      console.log('ด่านแรกผ่าน:', socket.id.length > 0);
      next();
    });

    // ข้อ 1: ให้ผ่านเฉพาะสายที่ส่ง token 'secret' มา ไม่อย่างนั้นให้ไม่ผ่าน
    // แนวทาง: server.use รับ function (socket, next); เรียก next() เพื่อให้ผ่าน หรือ next(new Error(...)) เพื่อไม่ให้ผ่าน
    server.use((socket, next) => {
      if (socket.handshake.auth.token === 'secret') next();
      else next(new Error('ไม่มีสิทธิ์'));
    });
  }
}

@Module({ providers: [Lesson42Gateway] })
export default class Lesson42Module {}
