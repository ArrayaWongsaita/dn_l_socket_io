// check ของบท 28 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson28Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson28Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson28').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ping ได้คำตอบ pong', async () => {
  void useLesson.getState().ping().catch(() => undefined);
  await vi.waitFor(() => {
    expect(useLesson.getState().pingReply, '\n→ ping ควรได้ pong ให้รอคำตอบแล้วเก็บใน pingReply').toBe('pong');
  }, { timeout: 4000 });
  console.log('ping ได้:', useLesson.getState().pingReply);
});

exercise(1, 'ถาม math:add แล้วเก็บคำตอบ', async () => {
  void useLesson.getState().add(2, 3).catch(() => undefined);
  await vi.waitFor(() => {
    expect(
      useLesson.getState().answer,
      '\n→ answer ควรเป็นข้อความ "5" ให้ตรวจชื่อ event math:add และใช้ await กับ emitWithAck เพื่อรอคำตอบ',
    ).toBe('5');
  }, { timeout: 4000 });
});
