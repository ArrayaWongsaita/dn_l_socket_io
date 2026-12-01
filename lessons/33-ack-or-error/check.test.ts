// check ของบท 33 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson33Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson33Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson33').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: math:div หาร 6 ด้วย 3 ได้ 2', async () => {
  await useLesson.getState().div(6, 3);
  expect(
    useLesson.getState().result,
    '\n→ div(6, 3) ควรเก็บคำตอบ "2" เป็นข้อความ: ถ้าได้ "-" ให้ดูว่า emitWithAck รอ ack ของ math:div หรือยัง',
  ).toBe('2');
  console.log('div ได้:', useLesson.getState().result);
});

exercise(1, 'server โยน error แล้ว client ได้ข้อความ', async () => {
  await useLesson.getState().div(1, 0);
  expect(
    useLesson.getState().error,
    '\n→ div(1, 0) ไม่มี ack เพราะ server โยน error: ควรได้ error "หารด้วยศูนย์ไม่ได้" จาก event exception (ถ้าได้ "-" ให้ดูว่าฟัง event ชื่อ exception หรือยัง และอ่านข้อความจาก data.message)',
  ).toBe('หารด้วยศูนย์ไม่ได้');

  // ล้าง error แล้วให้ server ส่ง exception มาตรง ๆ โดยไม่เรียก div: listener ต้องค้างอยู่ที่ socket
  useLesson.setState({ error: '-' });
  useLesson.getState().socket!.emit('math:div', { a: 2, b: 0 });
  await vi.waitFor(() => {
    expect(
      useLesson.getState().error,
      '\n→ server ส่ง exception อีกครั้งแล้ว error ควรกลับมา: ใช้ on (ไม่ใช่ once) และวาง listener ไว้ใน connect ไม่ใช่เก็บข้อความตายตัว',
    ).toBe('หารด้วยศูนย์ไม่ได้');
  }, { timeout: 4000 });
  console.log('error ได้:', useLesson.getState().error);
});
