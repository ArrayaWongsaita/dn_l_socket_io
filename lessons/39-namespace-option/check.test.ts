// check ของบท 39 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson39Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson39Module);
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ช่อง news ตอบ who ว่า news', async () => {
  useLesson.getState().connect(server.url, 'news');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson39').toBe(true);
  }, { timeout: 4000 });

  const who = await useLesson.getState().ask().catch(() => undefined);
  expect(who, '\n→ event who ที่ช่อง /lesson39 ควรได้คำตอบ news').toBe('news');
  console.log('who ที่ /lesson39 ได้:', who);
});

exercise(1, 'ช่อง sports แยก namespace ของตัวเอง', async () => {
  const socket = await connectTo(server.url, '/lesson39/sports').catch((error: Error) => {
    throw new Error(`\n→ ${error.message}: ต่อเข้า namespace /lesson39/sports ไม่ได้ ตรวจ option namespace ของ @WebSocketGateway บน SportsGateway`);
  });

  try {
    const who = await socket.timeout(4000).emitWithAck('who').catch(() => undefined);
    expect(who, '\n→ event who ที่ช่อง /lesson39/sports ควรได้คำตอบ sports ตรวจ namespace ของ SportsGateway ว่าต่างจากช่อง news')
      .toBe('sports');
    console.log('who ที่ /lesson39/sports ได้:', who);
  } finally {
    socket.close();
  }
});
