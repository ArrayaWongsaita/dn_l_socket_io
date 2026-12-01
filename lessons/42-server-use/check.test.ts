// check ของบท 42 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson42Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson42Module);
});

afterEach(async () => {
  vi.restoreAllMocks();
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ต่อด้วย token secret ผ่านด่านแรก', async () => {
  const log = vi.spyOn(console, 'log');
  useLesson.getState().connect(server.url, 'secret');
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ตัวอย่างควรต่อเข้า /lesson42 ด้วย token secret ได้').toBe(true);
  }, { timeout: 4000 });

  expect(log, '\n→ middleware ตัวอย่างควรพิมพ์ ด่านแรกผ่าน: true').toHaveBeenCalledWith('ด่านแรกผ่าน:', true);
  console.log('ด่านแรกผ่าน:', useLesson.getState().connected);
});

exercise(1, 'กันสายที่ token ไม่ถูกต้อง', async () => {
  useLesson.getState().connect(server.url, 'wrong');
  await vi.waitFor(() => {
    expect(
      useLesson.getState().error,
      '\n→ ต่อด้วย token wrong ต้องไม่ผ่าน: กลางทางที่ไม่ผ่านต้องเรียก next(new Error(...)) (ถ้า error ยังว่าง สายอาจค้างเพราะไม่ได้เรียก next)',
    ).toBe('ไม่มีสิทธิ์');
  }, { timeout: 4000 });
  console.log('connect_error ได้:', useLesson.getState().error);

  useLesson.getState().connect(server.url, 'secret');
  await vi.waitFor(() => {
    expect(
      useLesson.getState().connected,
      '\n→ token secret ต้องผ่านด่าน: ตรวจชื่อฟิลด์ token ที่อ่านจาก socket.handshake.auth ให้ตรง',
    ).toBe(true);
  }, { timeout: 4000 });
});
