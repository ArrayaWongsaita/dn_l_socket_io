// check ของบท 37 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson37Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const peers: Awaited<ReturnType<typeof connectTo>>[] = [];

beforeEach(async () => {
  server = await startLesson(Lesson37Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson37').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  for (const peer of peers.splice(0)) peer.disconnect();
  await server?.close();
});

it('ตัวอย่าง: เข้าห้อง blue แล้วได้รับ joined', async () => {
  const { socket, join, rooms } = useLesson.getState();
  const joined = collect<string>(socket!, 'joined');

  join('blue');
  const membership = await rooms().catch(() => undefined);
  expect(membership, '\n→ หลังส่ง join พร้อม blue แล้ว rooms ควรมีห้อง blue').toEqual(['blue']);
  await vi.waitFor(() => {
    expect(joined, '\n→ ห้อง blue ควรได้รับ joined หลังเข้าห้อง ตรวจชื่อ event และห้องที่เลือก').toEqual(['blue']);
  }, { timeout: 4000 });

  console.log('rooms:', membership);
  console.log('joined ได้:', joined[0]);
});

exercise(1, 'ส่ง say ให้ทุกคนในห้อง red', async () => {
  const { socket: c, join, rooms, say } = useLesson.getState();
  const a = await connectTo(server.url, '/lesson37');
  peers.push(a);
  const b = await connectTo(server.url, '/lesson37');
  peers.push(b);

  const aMessages = collect<string>(a, 'say');
  const bMessages = collect<string>(b, 'say');
  const cMessages = collect<string>(c!, 'say');

  a.emit('join', 'red');
  b.emit('join', 'blue');
  join('red');
  const memberships = await Promise.all([
    a.timeout(4000).emitWithAck('rooms'),
    b.timeout(4000).emitWithAck('rooms'),
    rooms(),
  ]).catch(() => undefined);
  expect(memberships, '\n→ ก่อนส่ง say ให้ A กับ C อยู่ห้อง red และ B อยู่ห้อง blue ตรวจ join และ rooms')
    .toEqual([['red'], ['blue'], ['red']]);

  say('red', 'hi');

  await vi.waitFor(() => {
    expect(aMessages, '\n→ A ในห้อง red ควรได้รับข้อความ hi ตรวจชื่อ event say ชื่อห้องจาก body.room และข้อความจาก body.text')
      .toEqual(['hi']);
    expect(cMessages, '\n→ C เป็นคนส่งและอยู่ห้อง red จึงควรได้รับข้อความ hi ด้วย ตรวจว่าส่งจาก server')
      .toEqual(['hi']);
  }, { timeout: 4000 });

  await sleep(1200);
  expect(bMessages, '\n→ B อยู่ห้อง blue จึงไม่ควรได้รับ say ให้เลือกห้อง red ก่อนส่ง').toHaveLength(0);
});
