// check ของบท 24 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson24Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson24Module);
  const socket = await connectTo(server.url, '/lesson24');
  useLesson.setState({ socket });
});
afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: อ่านข้อความตัวอย่างโดยไม่เก็บเป็นโน้ต', async () => {
  const lesson = useLesson.getState();
  const text = await lesson.socket!.timeout(4000).emitWithAck('note:preview', 'ลองส่งข้อความ');
  expect(text, '\n→ note:preview ควรส่งข้อความที่ client ส่งมากลับมา').toBe('ลองส่งข้อความ');
  console.log('ข้อความตัวอย่าง ได้:', text);

  await lesson.load();
  const { notes } = useLesson.getState();
  expect(notes, '\n→ เมื่อยังไม่ได้ส่งโน้ต รายการจาก note:list ควรว่าง').toEqual([]);
  console.log('note ที่เก็บได้:', notes);
});

exercise(1, 'server อ่านข้อความที่ส่งมากับ note:send', async () => {
  const lesson = useLesson.getState();
  lesson.send('hi');

  await vi.waitFor(async () => {
    await lesson.load();
    expect(
      useLesson.getState().notes,
      '\n→ ควรเก็บข้อความ "hi" ถ้าได้ (ไม่ใช่ข้อความ) ให้ใส่ @MessageBody() หน้า parameter ถ้ารายการว่างให้ตรวจชื่อ event note:send',
    ).toEqual(['hi']);
  }, { timeout: 4000 });
});
