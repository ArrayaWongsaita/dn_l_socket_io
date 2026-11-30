// check ของบท 01 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 01
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson01Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson01Module);
});
afterEach(() => useLesson.setState(initialState, true)); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
afterAll(() => server.close());

// เรียก action แล้วคืนข้อความ error ถ้า action พัง (ไม่พังคืน '')
const run = (action: (url: string) => Promise<void>) => action(server.url).then(() => '', (error: unknown) => String(error));

it('ตัวอย่าง: loadGreeting ขอคำทักทายจาก server แล้วเก็บไว้ใน greeting', async () => {
  await useLesson.getState().loadGreeting(server.url);
  console.log('loadGreeting ได้:', useLesson.getState().greeting);
  expect(useLesson.getState().greeting).toBe('สวัสดีจาก server บท 01');
});

exercise(1, 'loadTime ขอเวลาจาก server แล้วเก็บไว้ใน time', async () => {
  const error = await run(useLesson.getState().loadTime);
  expect(error, `loadTime พังระหว่างทำงาน: ${error} (ถ้าเป็น 404 หรืออ่าน JSON ไม่ได้ ดูว่าที่อยู่ต่อท้ายด้วย /lesson01/time ถูกไหม)`).toBe('');
  const { time } = useLesson.getState();
  expect(time, 'time ยังเป็น "-" แปลว่า loadTime ยังไม่ได้ set({ time: ... }) ลงใน state').not.toBe('-');
  expect(typeof time, `time ควรเป็นข้อความเวลา แต่ได้ ${typeof time} (ถ้าเป็น object หรือ undefined ให้ดูว่าอ่านฟิลด์ time ออกจาก JSON แล้ว และที่อยู่ลงท้ายด้วย /lesson01/time เป๊ะ)`).toBe('string');
  const age = Math.abs(Date.now() - new Date(time).getTime());
  expect(age, `time ควรเป็นเวลาปัจจุบันที่ server ตอบมา แต่ได้ "${time}"`).toBeLessThan(5000);
});
