// check ของบท 20 (ไม่ต้องแก้ไฟล์นี้)
import { Manager } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson20Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson20Module);
});
afterEach(() => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
});
afterAll(() => server.close());

it('ตัวอย่าง: เรียก connect() กับ socket ที่เก็บไว้', async () => {
  const socket = new Manager(server.url, { autoConnect: false }).socket('/lesson20');
  socket.once('connect', () => useLesson.setState({ status: 'ต่อแล้ว' }));
  useLesson.setState({ socket });
  useLesson.getState().connect();

  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ เรียก connect() แล้วสถานะควรเป็น ต่อแล้ว').toBe('ต่อแล้ว');
  }, { timeout: 2000 });
  console.log('connect ได้:', useLesson.getState().status);
});

exercise(1, 'เก็บ socket ไว้แล้วค่อยต่อ', async () => {
  const { init, connect } = useLesson.getState();
  init(server.url);
  const { socket } = useLesson.getState();
  expect(socket, '\n→ init() ควรสร้าง socket แล้วเก็บใน state ช่อง socket').toBeTruthy();

  const idleHint = '\n→ สร้างแล้วต่อเองทันที: ใส่ autoConnect: false และเรียก connect() หลัง init()';
  expect(socket?.connected, idleHint).toBe(false);
  expect(socket?.active, idleHint).toBe(false);
  await sleep(300);
  expect(socket?.connected, idleHint).toBe(false);

  connect();
  await vi.waitFor(() => {
    expect(socket?.connected, '\n→ เรียก connect() แล้วควรต่อติด ตรวจว่าที่อยู่ลงท้ายด้วย /lesson20').toBe(true);
    expect(useLesson.getState().status, '\n→ เมื่อต่อติด event connect ควรเปลี่ยนสถานะเป็น ต่อแล้ว').toBe('ต่อแล้ว');
  }, { timeout: 2000 });
});
