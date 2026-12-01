// check ของบท 13 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson13Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson13Module);
});
afterEach(() => {
  useLesson.getState().socket?.close();
  useLesson.setState(useLesson.getInitialState(), true);
});
afterAll(() => server.close());

it('ตัวอย่าง: อ่าน id หลัง connect แล้วถาม ping', async () => {
  let id = '';
  const socket = useLesson.getState().openExample(`${server.url}/lesson13`, (socketId) => {
    id = socketId;
  });
  useLesson.setState({ socket });
  await vi.waitFor(() => {
    expect(id, '\n→ ตัวอย่างควรได้ id เมื่อ socket ต่อติด').toBeTruthy();
  }, { timeout: 4000 });
  console.log('id ได้:', id.length > 0 ? '(มีค่า ' + id.length + ' ตัวอักษร)' : '(ว่าง)');

  socket.timeout(4000);
  await useLesson.getState().ask('ping').catch(() => undefined);
  expect(useLesson.getState().reply, '\n→ ถาม ping แล้วควรได้ pong จาก gateway บท 13').toBe('pong');
});

exercise(1, 'เก็บ id หลัง connect', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    const { id, socket } = useLesson.getState();
    expect(id, '\n→ id ว่างถ้าอ่านก่อนต่อติด ให้ตรวจด้วยว่าสะกด event connect ถูก').toBeTruthy();
    expect(id, '\n→ id ใน state ควรตรงกับ socket.id ของ socket ที่ต่อติด').toBe(socket?.id);
  }, { timeout: 4000 });
});
