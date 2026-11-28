// Prisma 7 อ่านค่าตั้งต่างๆ (ฐานข้อมูลอยู่ที่ไหน) จากไฟล์นี้
// ค่า fallback คือ Postgres ในเครื่องที่พอร์ต 5432 (ดู .env.example) ทำให้ `prisma generate` (ที่รันตอน pnpm install) ทำงานได้แม้ยังไม่มี .env
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'api/prisma/schema.prisma',
  migrations: { path: 'api/prisma/migrations', seed: 'tsx api/prisma/seed.ts' },
  datasource: {
    url: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/socket_io_basic',
  },
});
