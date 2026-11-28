import 'dotenv/config';
import { Injectable } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// PrismaService คือการเชื่อมต่อกับ Postgres (ใช้ตั้งแต่บท 14)
// class ไหนอยากใช้ก็ขอผ่าน constructor แล้วเรียก query ได้ เช่น this.prisma.user.findMany()
// มันยังไม่ต่อฐานข้อมูลจนกว่าจะมี query แรก บท 01-13 จึงรันได้โดยไม่ต้องเปิด Docker
@Injectable()
export class PrismaService extends PrismaClient {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? 'postgresql://socket:socket@localhost:5434/socket_io_basic' }) });
  }
}
