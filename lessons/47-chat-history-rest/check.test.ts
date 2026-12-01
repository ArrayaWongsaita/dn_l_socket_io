// check ของบท 47 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 47
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson47Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
const RUN = `${process.pid}-${Date.now()}`;
const room = `check46-room-${RUN}`;
const otherRoom = `check46-other-${RUN}`;
const sender = `check46-user-${RUN}`;
let server: Awaited<ReturnType<typeof startLesson>>;
let prisma: PrismaService;
let ids: number[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson47Module);
  prisma = server.app.get(PrismaService);
});

beforeEach(async () => {
  await prisma.message.deleteMany({ where: { OR: [{ room: { name: room } }, { room: { name: otherRoom } }, { user: { name: sender } }] } });
  const user = await prisma.user.upsert({ where: { name: sender }, update: {}, create: { name: sender } });
  const own = await prisma.room.upsert({ where: { name: room }, update: {}, create: { name: room } });
  const other = await prisma.room.upsert({ where: { name: otherRoom }, update: {}, create: { name: otherRoom } });

  ids = [];
  for (const text of ['หนึ่ง', 'สอง', 'สาม']) {
    const row = await prisma.message.create({ data: { text, user: { connect: { id: user.id } }, room: { connect: { id: own.id } } } });
    ids.push(row.id);
  }
  // ข้อความของห้องอื่นที่ใหม่กว่า: คำตอบที่ลืมกรองห้องจะหยิบอันนี้ขึ้นมาแทน
  await prisma.message.create({ data: { text: 'ห้องอื่น', user: { connect: { id: user.id } }, room: { connect: { id: other.id } } } });
});

afterAll(async () => {
  await prisma?.message.deleteMany({ where: { OR: [{ room: { name: room } }, { room: { name: otherRoom } }, { user: { name: sender } }] } });
  await prisma?.room.deleteMany({ where: { name: { in: [room, otherRoom] } } });
  await prisma?.user.deleteMany({ where: { name: sender } });
  await prisma?.$disconnect();
  await server?.close();
});

it('ตัวอย่าง: rooms/:room/count นับข้อความในห้องได้ 3', async () => {
  const count = await useLesson.getState().count(server.url, room);
  console.log('rooms/:room/count ได้:', count);
  expect(count, '\n→ rooms/:room/count (ให้มาแล้ว) ควรได้ 3: ตรวจว่า PrismaService ต่อฐานข้อมูลได้').toBe(3);
});

exercise(1, 'คืน 2 ข้อความล่าสุดของห้อง', async () => {
  const messages = await useLesson.getState().history(server.url, room, 2);
  console.log('rooms/:room/messages ได้:', messages.map((message) => message.text));

  expect(
    Array.isArray(messages),
    '\n→ ควรได้รายการข้อความจาก GET /lesson47/rooms/<ห้อง>/messages: ถ้าได้ error ให้ดูว่า findMany เขียนถูก',
  ).toBe(true);
  expect(
    messages.length,
    '\n→ limit=2 ควรได้ 2 ข้อความ: take ต้องใช้จำนวนที่มาจาก @Query("limit") (ห้องนี้มี 3 ข้อความ)',
  ).toBe(2);
  expect(
    messages.map((message) => message.id),
    '\n→ ควรได้ 2 ข้อความล่าสุด เรียงใหม่ไปเก่า: orderBy ต้องเรียง id จากมากไปน้อย และ where ต้องกรองเฉพาะห้อง room (ถ้าเห็นข้อความห้องอื่น = ลืมกรองห้อง)',
  ).toEqual([ids[2], ids[1]]);
  expect(
    messages.map((message) => message.text),
    '\n→ ข้อความที่ได้ควรเรียง "สาม" แล้ว "สอง": ตรวจ orderBy กับ take อีกครั้ง',
  ).toEqual(['สาม', 'สอง']);
});
