// check ของบท 31 (ไม่ต้องแก้ไฟล์นี้)
import type { Socket } from 'socket.io-client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import Lesson31Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let socket: Socket;

beforeEach(async () => {
  server = await startLesson(Lesson31Module);
  socket = await connectTo(server.url, '/lesson31');
});

afterEach(async () => {
  socket.close();
  await server.close();
});

it('ตัวอย่าง: math:add บวก 1 กับ 2 ได้ 3', async () => {
  const sum = await socket.timeout(1000).emitWithAck('math:add', { a: 1, b: 2 }).catch(() => 'ไม่มี ack');
  console.log(`add ได้: ${sum}`);
  expect(sum, '\n→ math:add ของ 1 กับ 2 ควรตอบ 3 (ถ้าได้ "ไม่มี ack" ให้ดูชื่อ event)').toBe(3);
});

exercise(1, 'StandardSchemaValidationPipe ปฏิเสธ body ที่ผิดกฎ', async () => {
  const wrong = await socket
    .timeout(500)
    .emitWithAck('math:add', { a: 'x', b: 1 })
    .then(() => null, () => 'rejected');
  expect(
    wrong,
    '\n→ ข้อมูลผิดยังได้คำตอบ: ใส่ pipe ด้วย @UsePipes(new StandardSchemaValidationPipe())',
  ).toBe('rejected');

  const sum = await socket.timeout(1000).emitWithAck('math:add', { a: 1, b: 2 }).catch(() => 'ไม่มี ack');
  expect(
    sum,
    '\n→ body ที่ถูกกฎควรผ่านและตอบ 3 (ตรวจชื่อ event math:add และ pipe ต้องไม่ปฏิเสธข้อมูลที่ถูก)',
  ).toBe(3);
});
