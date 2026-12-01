// check ของบท 11 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, beforeAll, expect, it } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson11Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let socket: Awaited<ReturnType<typeof connectTo>>;

beforeAll(async () => {
  server = await startLesson(Lesson11Module);
  socket = await connectTo(server.url, useLesson.getState().namespace);
});

afterAll(async () => {
  socket?.close();
  await server?.close();
});

it('ตัวอย่าง: ส่ง hello แล้วรับคำทักทาย', async () => {
  const reply = await socket.timeout(1000).emitWithAck('hello');
  console.log('hello ได้:', reply);
  expect(reply, 'ควรได้คำทักทายประจำบท ลองดูค่าที่ hello คืนด้วย return')
    .toBe('สวัสดีจาก server บท 11');
});

exercise(1, 'ส่ง ping แล้วรับ pong', async () => {
  const reply = await socket.timeout(1000).emitWithAck('ping').catch((error: unknown) => {
    throw new Error(
      '\n→ ถ้าไม่มีคำตอบ ดูว่าติด @SubscribeMessage แล้ว และสะกดชื่อ event ตรงกันไหม แล้วดูว่า method มี return หรือยัง',
      { cause: error },
    );
  });
  expect(reply, '\n→ ควรได้ pong เป็นคำตอบของ ping ลองดูค่าที่ method คืนด้วย return').toBe('pong');
});
