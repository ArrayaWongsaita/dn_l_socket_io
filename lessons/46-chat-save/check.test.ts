// check ของบท 46 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson46Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
const RUN = `${process.pid}-${Date.now()}`;
const room = `check45-room-${RUN}`;
const sender = `check45-user-${RUN}`;
let server: Awaited<ReturnType<typeof startLesson>>;
let prisma: PrismaService;

beforeAll(async () => {
  server = await startLesson(Lesson46Module);
  prisma = server.app.get(PrismaService);
});

beforeEach(async () => {
  await prisma.message.deleteMany({ where: { OR: [{ user: { name: sender } }, { room: { name: room } }] } });
  useLesson.getState().connect(server.url, sender);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson46 ด้วยชื่อผู้ส่ง').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await prisma.message.deleteMany({ where: { OR: [{ user: { name: sender } }, { room: { name: room } }] } });
  await prisma.room.deleteMany({ where: { name: room } });
  await prisma.user.deleteMany({ where: { name: sender } });
});

afterAll(async () => {
  await prisma?.$disconnect();
  await server?.close();
});

it('ตัวอย่าง: chat:count นับข้อความในห้องว่างได้ 0', async () => {
  const count = await useLesson.getState().count(room).catch(() => undefined);
  console.log('chat:count ได้:', count);
  expect(count, '\n→ chat:count (ให้มาแล้ว) ควรตอบ 0 สำหรับห้องที่ยังไม่มีข้อความ: ตรวจว่า PrismaService ต่อฐานข้อมูลได้').toBe(0);
});

exercise(1, 'บันทึก chat:send ลงตาราง Message', async () => {
  const { send, count } = useLesson.getState();
  const first = 'สวัสดีจากฐานข้อมูล';
  const second = 'อีกข้อความที่บันทึกแล้ว';

  send(room, first);
  await vi.waitFor(async () => {
    expect(
      await count(room).catch(() => -1),
      '\n→ หลังส่ง chat:send หนึ่งครั้ง chat:count ควรได้ 1: onSend ต้อง await this.prisma.message.create ให้เสร็จก่อน (ถ้า create error: Message มี text กับความสัมพันธ์ user/room ตามชื่อ)',
    ).toBe(1);
  }, { timeout: 8000 });

  send(room, second);
  await vi.waitFor(async () => {
    expect(
      await count(room).catch(() => -1),
      '\n→ หลังส่ง chat:send สองครั้ง chat:count ควรได้ 2: ทุกครั้งที่ chat:send ต้อง create หนึ่งแถวในตาราง Message',
    ).toBe(2);
  }, { timeout: 8000 });

  const rows = await prisma.message.findMany({
    where: { room: { name: room } },
    include: { user: true },
    orderBy: { id: 'asc' },
  });
  console.log('แถวในตาราง Message:', rows.map((row) => `${row.user.name}: ${row.text}`));

  expect(
    rows.map((row) => ({ from: row.user.name, text: row.text })),
    '\n→ สองแถวในตาราง Message ควรมี text ตามที่ส่ง และ user คือชื่อผู้ส่ง: create ต้องบันทึก text พร้อมเชื่อม user (ชื่อผู้ส่ง) และ room (ชื่อห้อง) ให้ครบ',
  ).toEqual([
    { from: sender, text: first },
    { from: sender, text: second },
  ]);
});
