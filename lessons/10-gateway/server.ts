// บท 10: gateway แรก (ฝั่ง server)
// ฝึก: @WebSocketGateway
// decorator นี้บอก Nest ให้ class นี้เป็น Socket.IO gateway
// namespace คือชื่อช่องที่ client ใช้ต่อเข้า gateway
// cors: ให้เว็บพอร์ต 3000 ต่อได้ ใส่ตามนี้
// cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' }

import { Module } from '@nestjs/common';
import { WebSocketGateway } from '@nestjs/websockets';

// ข้อ 1: ติด @WebSocketGateway ให้ client ต่อเข้า namespace ของบทนี้ได้
// แนวทาง: ติด decorator บน class ดูชื่อ namespace จากหน้าบทนี้ (cors ใส่ตามหัวไฟล์)
@WebSocketGateway({ namespace: 'lesson10', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
export class Lesson10Gateway {}

// ตัวอย่าง: ใส่ gateway ใน providers ของ module
@Module({ providers: [Lesson10Gateway] })
export default class Lesson10Module {}
