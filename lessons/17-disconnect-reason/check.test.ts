// check ของบท 17 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson17Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson17Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ต่อเข้า lesson17 แล้ว connected ควรเป็น true').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().leave();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ออกจาก namespace แล้ว connected เป็น false', async () => {
  useLesson.getState().leave();
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ หลัง leave() ตัวอย่างควรตั้ง connected เป็น false').toBe(false);
  }, { timeout: 4000 });
  console.log('connected หลัง leave:', useLesson.getState().connected);
});

exercise(1, 'เก็บ reason ตอนสายหลุด', async () => {
  expect(useLesson.getState().reason, '\n→ ก่อนสายหลุด reason ควรเป็น "-" ให้รอ event disconnect ก่อนตั้งค่า').toBe('-');
  useLesson.getState().leave();
  expect(useLesson.getState().reason, '\n→ หลัง leave() ควรได้ io client disconnect ตรวจชื่อ event disconnect และเก็บเฉพาะ reason ที่ได้รับ').toBe('io client disconnect');

  useLesson.getState().connect(server.url);
  const socket = useLesson.getState().socket!;
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ต่อเข้า lesson17 ครั้งที่สองแล้ว connected ควรเป็น true').toBe(true);
    expect(socket.io.engine.transport.name, '\n→ รอให้เปลี่ยน transport เป็น websocket ก่อนจำลองสายหลุด').toBe('websocket');
  }, { timeout: 4000 });

  socket.io.reconnection(false);
  socket.io.engine.transport.close();
  await vi.waitFor(() => {
    expect(useLesson.getState().reason, '\n→ เมื่อ transport ปิด ควรได้ transport close ให้ใช้ reason จาก event ทุกครั้ง').toBe('transport close');
  }, { timeout: 4000 });
});
