// check ของบท 48 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 48
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson48Module, { ChatGateway } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
const RUN = `${process.pid}-${Date.now()}`;
const room = `check47-room-${RUN}`;
const user = `check47-user-${RUN}`;
const live = { from: 'b', text: 'สด' };
let server: Awaited<ReturnType<typeof startLesson>>;
let prisma: PrismaService;
let gateway: ChatGateway;

beforeAll(async () => {
  server = await startLesson(Lesson48Module);
  prisma = server.app.get(PrismaService);
  gateway = server.app.get(ChatGateway);
});

beforeEach(async () => {
  await prisma.message.deleteMany({ where: { room: { name: room } } });
  const owner = await prisma.user.upsert({ where: { name: user }, update: {}, create: { name: user } });
  const chat = await prisma.room.upsert({ where: { name: room }, update: {}, create: { name: room } });
  // ประวัติ 2 แถว: อันแรกเก่ากว่า อันหลังใหม่กว่า
  for (const text of ['เก่า', 'ใหม่']) {
    await prisma.message.create({ data: { text, user: { connect: { id: owner.id } }, room: { connect: { id: chat.id } } } });
  }

  useLesson.getState().connect(server.url, 'a');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson48 ด้วยชื่อ a').toBe(true);
  }, { timeout: 4000 });
  const ack = await useLesson.getState().join(room).catch(() => undefined);
  expect(ack, '\n→ room:join (ให้มาแล้ว) ควรตอบ { ok: true, room } ภายใน 4 วินาที').toEqual({ ok: true, room });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await prisma.message.deleteMany({ where: { room: { name: room } } });
  await prisma.room.deleteMany({ where: { name: room } });
  await prisma.user.deleteMany({ where: { name: user } });
});

afterAll(async () => {
  await prisma?.$disconnect();
  await server?.close();
});

it('ตัวอย่าง: chat:message ที่มาก่อนถูกเก็บใน messages', async () => {
  gateway.server.to(room).emit('chat:message', live);
  await vi.waitFor(() => {
    expect(
      useLesson.getState().messages,
      '\n→ ฟัง chat:message แล้วเก็บข้อความที่ได้ลง messages (บท 26): ต่อเข้า /lesson48 ให้เสร็จก่อน',
    ).toEqual([live]);
  }, { timeout: 4000 });
  console.log('chat:message ได้:', useLesson.getState().messages);
});

exercise(1, 'ต่อประวัติหน้าข้อความสด', async () => {
  gateway.server.to(room).emit('chat:message', live);
  await vi.waitFor(() => {
    expect(
      useLesson.getState().messages,
      '\n→ ข้อความสดต้องมาก่อนโหลดประวัติ: ฟัง chat:message แล้วเก็บลง messages ให้ได้',
    ).toEqual([live]);
  }, { timeout: 4000 });

  const failure = await useLesson.getState().loadHistory(server.url, room).then(() => '', (reason: unknown) => String(reason));
  expect(
    failure,
    '\n→ loadHistory ต้องจบได้: ตรวจ path ของ fetch ว่าเป็น /lesson48/rooms/<ห้อง>/messages และอ่าน response.json()',
  ).toBe('');

  const messages = useLesson.getState().messages;
  console.log('หลัง loadHistory ได้:', messages.map((message) => message.text));
  expect(
    messages.map((message) => message.text),
    '\n→ ควรได้ ["เก่า", "ใหม่", "สด"]: ประวัติ (ใหม่ไปเก่า) ต้องกลับลำดับแล้วต่อหน้าข้อความสดที่มาก่อน (เหลือ 2 = แทนที่ข้อความสด; ได้ ["ใหม่", "เก่า", "สด"] = ลืมกลับลำดับ)',
  ).toEqual(['เก่า', 'ใหม่', 'สด']);
});
