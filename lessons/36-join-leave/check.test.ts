// check ของบท 36 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson36Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson36Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson36').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: rooms ตอนแรกยังไม่มีห้อง', async () => {
  const rooms = await useLesson.getState().rooms().catch(() => undefined);
  expect(rooms, '\n→ rooms ควรตอบเป็นรายการว่างตอนเพิ่งต่อ ให้ตัดห้องชื่อ socket id ออก').toEqual([]);
  console.log('rooms ตอนแรก:', rooms);
});

exercise(1, 'เข้าห้องตามชื่อที่ส่งมา', async () => {
  const { join, rooms } = useLesson.getState();

  join('red');
  expect(await rooms().catch(() => undefined),
    '\n→ ส่ง join พร้อม red แล้ว rooms ควรมี red ห้องเดียว ตรวจชื่อ event join และชื่อห้องที่ handler ใช้',
  ).toEqual(['red']);

  join('blue');
  expect(await rooms().catch(() => undefined),
    '\n→ ส่ง join พร้อม blue แล้ว rooms ควรมีทั้ง red และ blue ให้ใช้ชื่อห้องจาก room ทุกครั้ง',
  ).toEqual(['red', 'blue']);
});
