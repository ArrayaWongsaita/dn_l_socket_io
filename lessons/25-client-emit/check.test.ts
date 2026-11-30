// check ของบท 25 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, startLesson } from '../../kit/check.ts';
import Lesson25Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson25Module);
});
afterEach(async () => {
  await server.close();
});

it('ตัวอย่าง: ส่ง echo แล้วได้ echo:reply กลับมา', async () => {
  const socket = await connectTo(server.url, '/lesson25');
  try {
    const replies = collect<string>(socket, 'echo:reply');
    socket.emit('echo', 'hi');
    await vi.waitFor(() => {
      expect(replies, '\n→ ส่ง echo "hi" แล้วควรได้ echo:reply กลับมาหนึ่งครั้ง: ตรวจชื่อ event echo และ echo:reply').toHaveLength(1);
    }, { timeout: 1000 });
    expect(replies[0], '\n→ echo:reply ควรเป็นข้อความเดียวกับที่ส่งไป ("hi")').toBe('hi');
    console.log('echo:reply ได้:', replies[0]);
  } finally {
    socket.close();
  }
});

exercise(1, 'ทักทายคนที่เพิ่งต่อด้วย welcome', async () => {
  const received: string[] = [];
  const socket = await connectTo(server.url, '/lesson25', (s) => {
    s.on('welcome', (text: string) => received.push(text));
  });
  try {
    await vi.waitFor(() => {
      expect(received, '\n→ ต่อเข้า /lesson25 แล้วควรได้ event welcome ทันที: ตรวจว่าส่งด้วย client.emit และสะกดชื่อ event ว่า welcome เป๊ะ').not.toHaveLength(0);
    }, { timeout: 4000 });
    expect(typeof received[0], '\n→ ข้อความที่มากับ welcome ควรเป็น string').toBe('string');
    expect(received[0], '\n→ ข้อความใน welcome ต้องไม่ว่าง: ส่งข้อความอะไรก็ได้ที่ไม่ใช่ ""').not.toBe('');
    console.log('welcome ได้:', received[0]);
  } finally {
    socket.close();
  }
});
