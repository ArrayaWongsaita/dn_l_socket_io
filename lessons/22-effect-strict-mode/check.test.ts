// check ของบท 22 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson22Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson22Module);
});
afterEach(() => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
});
afterAll(() => server.close());

it('ตัวอย่าง: start แล้วขอข่าวหนึ่งครั้ง', async () => {
  const { start, connect } = useLesson.getState();
  start(server.url);
  const socket = useLesson.getState().socket!;
  await vi.waitFor(() => {
    expect(socket.connected, '\n→ start ควรต่อเข้า /lesson22').toBe(true);
  }, { timeout: 2000 });
  socket.emit('shout');
  await vi.waitFor(() => {
    expect(useLesson.getState().news, '\n→ ส่ง shout หนึ่งครั้งควรได้รับข่าวใหม่หนึ่งข้อความ').toEqual(['ข่าวใหม่']);
  }, { timeout: 2000 });
  console.log('start แล้ว news:', useLesson.getState().news);

  const stopConnection = connect();
  stopConnection();
  expect(socket.connected, '\n→ cleanup ที่ connect คืนมาควรปิดสาย').toBe(false);
  console.log('cleanup ของ connect ได้:', socket.connected);
});

exercise(1, 'ถอด listener และปิดสายเมื่อ cleanup', async () => {
  const { start } = useLesson.getState();
  const cleanupHint = '\n→ cleanup ควรเรียกได้ ตรวจชื่อ stopListening() และ disconnect()';
  const stop = start(server.url);
  expect(stop, '\n→ start ควรคืน function ให้ useEffect เรียกตอน cleanup').toBeTypeOf('function');
  expect(stop, cleanupHint).not.toThrow();
  const stop2 = start(server.url);

  const socket = useLesson.getState().socket!;
  await vi.waitFor(() => {
    expect(socket.connected, '\n→ start รอบที่สองควรต่อเข้า /lesson22 ได้อีกครั้ง').toBe(true);
  }, { timeout: 2000 });
  socket.emit('shout');
  await vi.waitFor(() => {
    expect(useLesson.getState().news, '\n→ ส่ง shout แล้วควรได้ข่าว ตรวจว่า start เริ่มฟังอีกครั้ง').not.toHaveLength(0);
  }, { timeout: 2000 });
  expect(useLesson.getState().news, '\n→ ข่าวมา 2 ครั้ง: cleanup ถอด listener รอบแรกหรือยัง').toHaveLength(1);

  expect(stop2, cleanupHint).not.toThrow();
  expect(socket.connected, '\n→ หลัง cleanup รอบที่สอง socket ควรปิดสาย ตรวจว่าเรียก disconnect()').toBe(false);
});
