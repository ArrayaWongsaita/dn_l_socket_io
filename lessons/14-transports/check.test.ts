// check ของบท 14 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson14Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson14Module);
});
afterEach(() => {
  useLesson.getState().socket?.close();
  useLesson.setState(useLesson.getInitialState(), true);
});
afterAll(() => server.close());

it('ตัวอย่าง: จดชื่อสายแรกที่ใช้ตอนต่อ', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().transports[0], '\n→ ตอน open ควรจดชื่อสายแรกจาก transport.name').toBe('polling');
  }, { timeout: 3000 });
  const { transports, socket, ask } = useLesson.getState();
  console.log('ต่อครั้งแรกด้วย:', transports[0]);

  socket!.timeout(4000);
  await ask('ping').catch(() => undefined);
  expect(useLesson.getState().reply, '\n→ ส่ง ping แล้วควรได้ pong จาก gateway บท 14').toBe('pong');
});

exercise(1, 'จดชื่อสายใหม่หลัง upgrade', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    const { transports } = useLesson.getState();
    expect(transports, '\n→ ควรจดชื่อสายเพิ่มอีกหนึ่งชื่อ ตรวจว่าสะกด upgrade ถูกและฟัง event จาก engine').toHaveLength(2);
    expect(transports, '\n→ ชื่อที่จดหลัง upgrade ต้องมาจาก .name ของ transport ที่ event ส่งมา').toEqual(['polling', 'websocket']);
  }, { timeout: 3000 });
});
