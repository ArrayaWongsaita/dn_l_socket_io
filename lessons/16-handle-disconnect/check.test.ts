// check ของบท 16 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson16Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let second: Awaited<ReturnType<typeof connectTo>> | undefined;

beforeEach(async () => {
  server = await startLesson(Lesson16Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().id, '\n→ ต่อเข้า lesson16 แล้วควรได้ id ของสายแรก').toBeTruthy();
  }, { timeout: 4000 });
  second = await connectTo(server.url, '/lesson16');
});

afterEach(async () => {
  vi.restoreAllMocks();
  second?.disconnect();
  second = undefined;
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: who ได้ 2 แล้วดู id ของสายที่ออก', async () => {
  const log = vi.spyOn(console, 'log');
  const { id, socket, who, disconnect } = useLesson.getState();
  socket!.timeout(4000);
  await who().catch(() => undefined);
  const { count } = useLesson.getState();
  expect(count, '\n→ who ควรได้ 2 เมื่อต่อเข้า lesson16 สองสาย').toBe(2);
  console.log('who ได้:', count);

  disconnect();
  await vi.waitFor(() => {
    expect(log, '\n→ handleDisconnect ในตัวอย่างควรพิมพ์ id ของสายที่ออก').toHaveBeenCalledWith('handleDisconnect ได้:', id);
  }, { timeout: 4000 });
});

exercise(1, 'เอา id ของสายที่ออกจาก ids', async () => {
  const { id, socket, who, ask } = useLesson.getState();
  second!.disconnect();
  await vi.waitFor(async () => {
    socket!.timeout(1000);
    await who().catch(() => undefined);
    expect(useLesson.getState().count, '\n→ who ยังได้ 2: handleDisconnect เอา id ออกหรือยัง และสะกดชื่อเมธอดถูกไหม').toBe(1);
  }, { timeout: 4000 });

  socket!.timeout(4000);
  const ids = await ask<string[]>('ids').catch(() => undefined);
  expect(ids, '\n→ ids ควรเหลือ id ของสายที่ยังต่ออยู่: ลบ id ของสายที่ออกถูกตัวไหม').toEqual([id]);
});
