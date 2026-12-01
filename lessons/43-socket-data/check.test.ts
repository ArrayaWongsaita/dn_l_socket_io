// check ของบท 43 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson43Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson43Module);
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: middleware เก็บชื่อใน socket.data แล้ว whoami ตอบชื่อนั้น', async () => {
  useLesson.getState().connect(server.url, 'secret', 'dao');
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ตัวอย่างควรต่อเข้า /lesson43 ด้วย token secret ได้').toBe(true);
  }, { timeout: 4000 });

  const who = await useLesson.getState().ask().catch(() => undefined);
  expect(who, '\n→ whoami ควรตอบชื่อจาก socket.data.name ที่ middleware เก็บไว้: ตัวอย่างควรได้ dao').toBe('dao');
  console.log('whoami ได้:', who);
});

it('ตัวอย่าง: ต่อด้วย token ผิดแล้วอ่านข้อความจาก connect_error', async () => {
  const message = await useLesson.getState().openExample(server.url);
  expect(message, '\n→ connect_error ควรพา error.message จาก server มาให้').toBe('ไม่มีสิทธิ์');
  console.log('connect_error ได้:', message);
});

exercise(1, 'แสดงข้อความตอนต่อไม่ผ่าน', async () => {
  useLesson.getState().connect(server.url, 'wrong', 'dao');
  await vi.waitFor(() => {
    expect(
      useLesson.getState().error,
      '\n→ ต่อด้วย token wrong ต้องไม่ผ่าน: ฟัง connect_error แล้วเก็บ error.message (string) ไว้ที่ error ไม่ใช่ error ทั้งก้อน (ถ้ายังว่าง อาจฟัง event ผิดชื่อ)',
    ).toBe('ไม่มีสิทธิ์');
  }, { timeout: 4000 });
  console.log('connect_error ได้:', useLesson.getState().error);

  useLesson.getState().connect(server.url, 'secret', 'dao');
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ token secret ต้องผ่าน: หลังต่อไม่ผ่านแล้วต่อใหม่ สถานะต้องกลับมาต่อได้').toBe(true);
  }, { timeout: 4000 });
});
