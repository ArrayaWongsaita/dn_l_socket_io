// check ของบท 32 (ไม่ต้องแก้ไฟล์นี้)
import type { Socket } from 'socket.io-client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { connectTo, exercises, startLesson, waitFor } from '../../kit/check.ts';
import Lesson32Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let socket: Socket;

beforeEach(async () => {
  server = await startLesson(Lesson32Module);
  socket = await connectTo(server.url, '/lesson32');
});

afterEach(async () => {
  socket.close();
  await server.close();
});

it('ตัวอย่าง: math:div หาร 6 ด้วย 3 ได้ 2', async () => {
  const result = await socket.timeout(1000).emitWithAck('math:div', { a: 6, b: 3 }).catch(() => 'ไม่มี ack');
  console.log(`div ได้: ${result}`);
  expect(result, '\n→ math:div ของ 6 กับ 3 ควรตอบ 2 (ถ้าได้ "ไม่มี ack" ให้ดูชื่อ event)').toBe(2);
});

exercise(1, 'ตัวหารเป็น 0 ได้ exception ข้อความของเรา', async () => {
  const pending = waitFor<{ status?: string; message?: string }>(socket, 'exception', 1000);
  socket.emit('math:div', { a: 1, b: 0 });
  const error = await pending.catch(() => null);
  console.log('exception ได้:', JSON.stringify(error));
  expect(
    error,
    '\n→ b เป็น 0 ต้องได้ exception ข้อความ "หารด้วยศูนย์ไม่ได้": ถ้ายังตอบ Infinity ให้โยน WsException (ถ้าได้ Internal server error แปลว่าใช้ Error ธรรมดา)',
  ).toMatchObject({ status: 'error', message: 'หารด้วยศูนย์ไม่ได้' });

  const result = await socket.timeout(1000).emitWithAck('math:div', { a: 6, b: 3 }).catch(() => 'ไม่มี ack');
  expect(result, '\n→ หาร 6 ด้วย 3 ต้องยังตอบ 2: โยน exception เฉพาะเมื่อ b เป็น 0').toBe(2);
});
