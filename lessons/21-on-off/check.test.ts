// check ของบท 21 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson21Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson21Module);
});
beforeEach(async () => {
  const { init, connect } = useLesson.getState();
  init(server.url);
  connect();
  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ ต่อเข้า /lesson21 แล้วสถานะควรเป็น ต่อแล้ว').toBe('ต่อแล้ว');
  }, { timeout: 2000 });
});
afterEach(() => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
});
afterAll(() => server.close());

it('ตัวอย่าง: ถอด listener ของ connect แล้วฟังข่าว', async () => {
  const { socket, listen } = useLesson.getState();
  const remaining = socket!.listeners('connect').length;
  expect(remaining, '\n→ หลังต่อสำเร็จควรถอด listener ของ connect ที่อัปเดตสถานะแล้ว').toBe(0);
  console.log('off ได้:', remaining);

  listen();
  socket!.emit('shout');
  await vi.waitFor(() => {
    expect(useLesson.getState().news, '\n→ ฟัง announce แล้วส่ง shout ควรได้ข่าวใหม่หนึ่งข้อความ').toEqual(['ข่าวใหม่']);
  }, { timeout: 2000 });
  console.log('news หลังฟัง:', useLesson.getState().news);
});

exercise(1, 'ถอดเฉพาะ listener ที่เก็บข่าว', async () => {
  const { socket, listen, stopListening } = useLesson.getState();
  listen();
  socket!.emit('shout');
  await vi.waitFor(() => {
    expect(useLesson.getState().news, '\n→ ก่อนหยุดฟังควรมีข่าวหนึ่งข้อความ ตรวจว่า listen() ฟัง announce').toHaveLength(1);
  }, { timeout: 2000 });

  const spy = vi.fn();
  socket!.on('announce', spy);
  stopListening();
  socket!.emit('shout');
  await vi.waitFor(() => {
    expect(spy, '\n→ listener ตัวอื่นควรยังได้ข่าว ใช้ off โดยส่ง function ของตัวที่จะถอดด้วย').toHaveBeenCalledWith('ข่าวใหม่');
  }, { timeout: 2000 });
  await sleep(300);
  expect(useLesson.getState().news, '\n→ หยุดฟังแล้วข่าวต้องไม่เพิ่ม ตรวจชื่อ event announce และใช้ function ตัวเดียวกับที่ใช้ on').toHaveLength(1);
  expect(useLesson.getState().listening, '\n→ หลังถอด listener แล้วให้เปลี่ยน listening เป็น false').toBe(false);
});
