// check ของบท 26 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson26Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson26Module);
});
afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ฟัง connect แล้วสถานะเป็นต่อแล้ว', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ต่อเข้า /lesson26 แล้ว event connect ควรตั้ง connected เป็น true').toBe(true);
  }, { timeout: 4000 });
  console.log('connected ได้:', useLesson.getState().connected);
});

exercise(1, 'ฟัง welcome แล้วเก็บข้อความไว้', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(
      useLesson.getState().welcome,
      '\n→ ต่อเข้า /lesson26 แล้วควรได้ข้อความจาก event welcome: ตรวจชื่อ event ว่า welcome เป๊ะ และลงทะเบียน on ก่อนสั่ง connect()',
    ).not.toBe('');
  }, { timeout: 4000 });
  expect(
    useLesson.getState().welcome,
    '\n→ state welcome ควรเก็บข้อความที่มากับ event ("ยินดีต้อนรับ") ไม่ใช่ชื่อ event: ใช้ argument ของ function ที่ on รับมา',
  ).toBe('ยินดีต้อนรับ');
});
