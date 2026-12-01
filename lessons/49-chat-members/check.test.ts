// check ของบท 49 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 49
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson49Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const peers: Awaited<ReturnType<typeof connectTo>>[] = [];

beforeEach(async () => {
  server = await startLesson(Lesson49Module);
  useLesson.getState().connect(server.url, 'a');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson49 ด้วยชื่อ a').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  for (const peer of peers.splice(0)) peer.disconnect();
  await server.close();
});

it('ตัวอย่าง: room:count นับ socket ทุกตัวที่ต่ออยู่', async () => {
  const b = await connectTo(server.url, '/lesson49', undefined, { name: 'b' });
  peers.push(b);

  const total = await useLesson.getState().count().catch(() => undefined);
  expect(
    total,
    '\n→ room:count ควรตอบ 2: fetchSockets ของ server คืน socket ทุกตัวที่ต่ออยู่ ไม่ใช่เฉพาะในห้อง',
  ).toBe(2);
  console.log('room:count ได้:', total);
});

exercise(1, 'บอกชื่อทุกคนในห้อง', async () => {
  const a = useLesson.getState();
  const b = await connectTo(server.url, '/lesson49', undefined, { name: 'b' });
  const c = await connectTo(server.url, '/lesson49', undefined, { name: 'c' });
  peers.push(b, c);

  const acks = await Promise.all([
    a.join('general'),
    b.timeout(4000).emitWithAck('room:join', 'general'),
    c.timeout(4000).emitWithAck('room:join', 'other'),
  ]).catch(() => undefined);
  expect(
    acks,
    '\n→ ก่อนถาม ให้ A กับ B เข้า general และ C เข้า other ด้วย room:join (ให้มาแล้ว): ตรวจว่า ack มาครบทั้งสามคน',
  ).toEqual([{ ok: true, room: 'general' }, { ok: true, room: 'general' }, { ok: true, room: 'other' }]);

  const names = await a.members('general').catch(() => undefined);
  console.log('members("general") ได้:', names);
  expect(
    names ? [...names].sort() : names,
    '\n→ members("general") ควรได้ ["a", "b"] เรียงแล้ว: ตรวจชื่อ event room:members, in(room) ต้องเลือกห้อง general, fetchSockets ต้อง await, แล้ว map เอา data.name ไม่ใช่ id (C อยู่ other จึงไม่ควรติดมา)',
  ).toEqual(['a', 'b']);
});
