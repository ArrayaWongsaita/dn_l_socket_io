// check ของบท 15 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson15Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson15Module);
});
afterEach(async () => {
  vi.restoreAllMocks();
  useLesson.getState().socket?.close();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ดู id ตอนต่อ แล้วถาม who', async () => {
  const log = vi.spyOn(console, 'log');
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().id, '\n→ ต่อเข้า lesson15 แล้วควรได้ id').toBeTruthy();
  }, { timeout: 4000 });

  const { id, socket, who } = useLesson.getState();
  expect(log, '\n→ handleConnection ในตัวอย่างควรพิมพ์ id ของสายที่เพิ่งต่อ').toHaveBeenCalledWith('client.id ได้:', id);
  socket!.timeout(4000);
  await who().catch(() => undefined);
  const { count } = useLesson.getState();
  expect([0, 1], '\n→ ต่อหนึ่งสายแล้ว who ควรตอบจำนวน id ที่เก็บไว้เป็น 0 หรือ 1').toContain(count);
  console.log('who ได้:', count);
});

exercise(1, 'เก็บ id ของทุกสายที่ต่อเข้ามา', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().id, '\n→ ต่อเข้า lesson15 แล้วควรได้ id ของสายแรก').toBeTruthy();
  }, { timeout: 4000 });

  const { id, socket, who, ask } = useLesson.getState();
  const second = await connectTo(server.url, '/lesson15');
  try {
    socket!.timeout(4000);
    await who().catch(() => undefined);
    expect(useLesson.getState().count, '\n→ who ควรได้ 2 เพราะต่อมา 2 สาย: handleConnection เก็บ id หรือยัง').toBe(2);

    socket!.timeout(4000);
    const ids = await ask('ids').catch(() => undefined);
    expect(ids, '\n→ ids ควรตรงกับรหัสของทั้งสองสาย: ใช้ client.id ของแต่ละสาย').toEqual([id, second.id]);
  } finally {
    second.close();
  }
});
