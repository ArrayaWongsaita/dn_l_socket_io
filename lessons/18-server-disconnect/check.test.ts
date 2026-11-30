// check ของบท 18 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson18Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson18Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().connected, '\n→ ควรต่อเข้า lesson18 ได้ ตรวจชื่อ namespace ของ server และ client').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().leave();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ส่ง hello แล้วให้ server ตัดสาย', async () => {
  const reply = await useLesson.getState().hello().catch(() => undefined);
  expect(reply, '\n→ ควรได้คำทักทายจากบท 18 ตรวจชื่อ event hello และค่าที่ server ส่งกลับ').toBe('สวัสดีจาก server บท 18');
  console.log('hello ได้:', reply);

  useLesson.getState().socket!.emit('example:disconnect');
  await vi.waitFor(() => {
    expect(useLesson.getState().reason, '\n→ ตัวอย่างควรบอกว่า server ตัดสาย ตรวจ event example:disconnect และ socket ที่ server ตัด').toBe('io server disconnect');
  }, { timeout: 4000 });
  console.log('disconnect ได้:', useLesson.getState().reason);
});

exercise(1, 'ให้ server ตัดสายของคนที่ส่ง kick', async () => {
  useLesson.getState().kick();

  await vi.waitFor(() => {
    const { reason, connected } = useLesson.getState();
    expect(reason, '\n→ ถ้า reason ไม่เปลี่ยน แปลว่า server ยังไม่ได้ตัดสาย ตรวจชื่อ event kick และเรียกเมธอดตัดสายของ socket ที่ส่ง event มา').toBe('io server disconnect');
    expect(connected, '\n→ หลัง server ตัดสาย connected ควรเป็น false ตรวจว่าตัดสายของคนที่ส่ง kick').toBe(false);
  }, { timeout: 4000 });
});
