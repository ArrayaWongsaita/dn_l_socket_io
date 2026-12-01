// check ของบท 09 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson09Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson09Module);
});
afterAll(() => server.close());

it('ตัวอย่าง: peekUnknown ถามด้วย sid ที่ไม่มี', async () => {
  await useLesson.getState().peekUnknown(server.url);
  const { unknown } = useLesson.getState();
  console.log('peekUnknown ได้:', unknown);
  expect(unknown, 'ควรได้ข้อความ Session ID unknown จาก polling request ที่ใช้ sid=nope')
    .toBe('{"code":1,"message":"Session ID unknown"}');
});

exercise(1, 'peek อ่านคำตอบแรกจาก Socket.IO', async () => {
  await useLesson.getState().peek(server.url).catch((error: unknown) => {
    throw new Error('\n→ peek ขอข้อมูลไม่สำเร็จ ลองตรวจ URL และการเรียก fetch', { cause: error });
  });

  await vi.waitFor(() => {
    const { handshake } = useLesson.getState();
    expect(typeof handshake, '\n→ handshake ควรเป็นข้อความ ลองอ่าน response ด้วย .text()').toBe('string');
    expect(handshake !== '-', '\n→ handshake ยังเป็น "-" ลองเก็บข้อความที่ได้ลงใน handshake').toBe(true);
    expect(handshake.includes('Cannot GET') || handshake.includes('"statusCode":404'),
      '\n→ server หา path ไม่เจอ (404) ลองตรวจว่าใช้ /socket.io/').toBe(false);
    expect(handshake.startsWith('{"code":1'),
      '\n→ server ตอบ Session ID unknown ให้เอา sid ออกจาก request แรก').toBe(false);
    expect(handshake.startsWith('0{'),
      '\n→ คำตอบแรกควรขึ้นต้นด้วย 0{ ลองตรวจ query ว่าระบุ EIO=4 และ transport=polling').toBe(true);
    expect(handshake.includes('"sid"'), '\n→ คำตอบแรกควรมี sid ลองเก็บข้อความที่ server ตอบมาทั้งหมด').toBe(true);
    expect(handshake.includes('"upgrades"'), '\n→ คำตอบแรกควรมี upgrades ลองเก็บข้อความที่ server ตอบมาทั้งหมด').toBe(true);
  });

  const { handshake } = useLesson.getState();
  console.log('peek ได้:', handshake.replace(/"sid":"[^"]+"/, '"sid":"…"'));
});
