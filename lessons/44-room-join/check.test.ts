// check ของบท 44 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson44Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson44Module);
  useLesson.getState().connect(server.url, 'dao');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson44 ด้วยชื่อ dao').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: room:list ตอนแรกยังไม่มีห้อง', async () => {
  const rooms = await useLesson.getState().rooms().catch(() => undefined);
  expect(rooms, '\n→ room:list ควรตอบรายการว่างตอนเพิ่งต่อ ให้ตัดห้องชื่อ socket id ออก').toEqual([]);
  console.log('room:list ตอนแรก:', rooms);
});

exercise(1, 'เข้าห้อง general พร้อม ack', async () => {
  const ack = await useLesson.getState().join('general').catch(() => undefined);
  expect(
    ack,
    '\n→ room:join ต้องตอบ ack ภายใน 4 วินาทีเป็น { ok: true, room: "general" }: ตรวจชื่อ event ใน @SubscribeMessage และดูว่า handler return อะไร',
  ).toEqual({ ok: true, room: 'general' });

  const rooms = await useLesson.getState().rooms().catch(() => undefined);
  expect(
    rooms,
    '\n→ หลัง room:join แล้ว room:list ควรได้ ["general"]: handler ต้องเรียก client.join(room) ด้วยชื่อห้องที่รับมา',
  ).toEqual(['general']);
  console.log('room:join ได้:', ack);
});
