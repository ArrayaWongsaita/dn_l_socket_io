// check ของบท 23 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson23Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson23Module);
});
afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: connect แล้ว emit โน้ตต้อนรับ', async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ connect ควรต่อเข้า /lesson23').toBe(true);
  }, { timeout: 4000 });

  await vi.waitFor(async () => {
    await useLesson.getState().load();
    expect(useLesson.getState().notes, '\n→ หลังต่อติด ตัวอย่างควร emit โน้ต "ต่อแล้ว" ไปให้ server').toEqual(['ต่อแล้ว']);
  }, { timeout: 4000 });
  console.log('load ได้:', useLesson.getState().notes.length);
});

exercise(1, 'send ส่งโน้ตไปเก็บที่ server', async () => {
  const socket = await connectTo(server.url, '/lesson23');
  useLesson.setState({ socket });
  useLesson.getState().send('hi');

  await vi.waitFor(async () => {
    await useLesson.getState().load();
    expect(
      useLesson.getState().notes,
      '\n→ หลัง send("hi") server ควรมีโน้ต ["hi"]: ตรวจชื่อ event ว่า note:send เป๊ะ และส่ง text เป็น argument ที่สอง (ไม่ใช่ไม่ส่งข้อมูลหรือห่อเป็น object)',
    ).toEqual(['hi']);
  }, { timeout: 4000 });
});
