// check ของบท 27 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson27Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson27Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson27').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: math:double ตอบด้วยเลขสองเท่า', async () => {
  const reply = await useLesson.getState().ask('math:double', 4);
  expect(reply, '\n→ math:double ควรตอบ 8 เมื่อส่งเลข 4').toBe(8);
  console.log('math:double ได้:', reply);
});

exercise(1, 'math:add ตอบด้วยผลบวก', async () => {
  const reply = await useLesson.getState().ask('math:add', { a: 2, b: 3 });
  expect(reply, '\n→ math:add ยังไม่ได้คำตอบใน 1 วินาที ให้ตรวจชื่อ event ใน @SubscribeMessage และดูว่า handler มี return').toBeDefined();
  expect(reply, '\n→ math:add ควรตอบผลบวกเป็นตัวเลข ถ้าได้ 0 ให้ return ผลบวกของ a กับ b').toBe(5);
});
