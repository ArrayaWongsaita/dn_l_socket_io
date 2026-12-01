// check ของบท 40 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson40Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson40Module);
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ส่งชื่อ x ไปกับ handshake แล้ว whoami ตอบ x', async () => {
  useLesson.setState({ socket: useLesson.getState().openExample(server.url) });
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ socket ตัวอย่างควรต่อเข้า /lesson40').toBe(true);
  }, { timeout: 4000 });

  const who = await useLesson.getState().ask().catch(() => undefined);
  expect(who, '\n→ server อ่านชื่อจาก handshake.auth.name: ตัวอย่างควรได้ x').toBe('x');
  console.log('whoami ได้:', who);
});

exercise(1, 'ส่งชื่อ dao ไปกับ handshake', async () => {
  useLesson.getState().connect(server.url, 'dao');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson40: ตรวจชื่อ namespace ให้ตรง และ option auth ต้องเป็น object { name }').toBe(true);
  }, { timeout: 4000 });

  const who = await useLesson.getState().ask().catch(() => undefined);
  expect(
    who,
    '\n→ whoami ควรได้ชื่อ dao ที่ส่งไปกับ handshake: ใส่ชื่อใน option auth เป็น object { name } ไม่ใช่ query หรือส่งเป็น string',
  ).toBe('dao');
  console.log('whoami ได้:', who);
});
