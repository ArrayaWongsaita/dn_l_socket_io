import 'dotenv/config';
import { Injectable } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';

// PrismaService คือการเชื่อมต่อกับ Postgres (ใช้ตั้งแต่บท 16)
// class ไหนอยากใช้ก็ขอผ่าน constructor แล้วเรียก query ได้ เช่น this.prisma.user.findMany()
// มันยังไม่ต่อฐานข้อมูลจนกว่าจะมี query แรก บท 01-13 จึงรันได้โดยไม่ต้องมี Postgres
@Injectable()
export class PrismaService extends PrismaClient {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/socket_io_basic' }) });
  }
}
