// check ของบท 19 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson19Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson19Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ควรต่อเข้า lesson19 ได้ ตรวจชื่อ namespace ของ server และ client').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().leave();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: Socket.IO ต่อใหม่เองหลังสายหลุด', async () => {
  const socket = useLesson.getState().socket!;
  const oldId = socket.id;
  useLesson.getState().drop();

  await vi.waitFor(() => {
    expect(socket.connected && socket.id !== oldId, '\n→ หลังส่ง drop ควรต่อใหม่และได้ id ใหม่ ตรวจว่า server ปิด transport').toBe(true);
    expect(useLesson.getState().connects, '\n→ เมื่อเชื่อมต่อครั้งแรกและต่อใหม่ ควรนับ event connect ได้สองครั้ง').toBe(2);
  }, { timeout: 4000 });
  console.log('id ใหม่หลัง reconnect:', '(ต่างจากเดิม)');
});

exercise(1, 'นับครั้งที่พยายามต่อใหม่', async () => {
  expect(useLesson.getState().attempts, '\n→ ก่อนส่ง drop ควรยังไม่มีครั้งที่พยายามต่อใหม่ ตรวจว่าไม่ได้นับ event connect').toBe(0);
  useLesson.getState().drop();

  await vi.waitFor(() => {
    expect(useLesson.getState().attempts, '\n→ หลังส่ง drop ค่า attempts ควรเพิ่มขึ้น ตรวจชื่อ reconnect_attempt และฟัง event ที่ socket.io (manager)').toBeGreaterThanOrEqual(1);
  }, { timeout: 4000 });
});
