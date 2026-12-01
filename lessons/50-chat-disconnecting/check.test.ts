// check ของบท 49 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 49
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, startLesson } from '../../kit/check.ts';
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
  vi.restoreAllMocks();
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  for (const peer of peers.splice(0)) peer.disconnect();
  await server.close();
});

it('ตัวอย่าง: handleDisconnect มาหลังห้องถูกเก็บกวาดแล้ว', async () => {
  const b = await connectTo(server.url, '/lesson49', undefined, { name: 'b' });
  peers.push(b);
  await b.timeout(4000).emitWithAck('room:join', 'general');

  const log = vi.spyOn(console, 'log');
  b.disconnect();
  await vi.waitFor(() => {
    expect(
      log,
      '\n→ handleDisconnect ของตัวอย่างควรพิมพ์ ออกแล้ว: b rooms ตอน disconnect: 0',
    ).toHaveBeenCalledWith('ออกแล้ว:', 'b', 'rooms ตอน disconnect:', 0);
  }, { timeout: 4000 });
  console.log('handleDisconnect ได้:', log.mock.calls.find((args) => args[0] === 'ออกแล้ว:')?.join(' '));
});

exercise(1, 'บอกทุกห้องว่าใครหลุด', async () => {
  const a = useLesson.getState().socket!;
  const b = await connectTo(server.url, '/lesson49', undefined, { name: 'b' });
  const c = await connectTo(server.url, '/lesson49', undefined, { name: 'c' });
  const d = await connectTo(server.url, '/lesson49', undefined, { name: 'd' });
  peers.push(b, c, d);

  const acks = await Promise.all([
    useLesson.getState().join('general'),
    useLesson.getState().join('random'),
    b.timeout(4000).emitWithAck('room:join', 'general'),
    c.timeout(4000).emitWithAck('room:join', 'random'),
    d.timeout(4000).emitWithAck('room:join', 'other'),
  ]).catch(() => undefined);
  expect(
    acks,
    '\n→ ก่อนตรวจ ให้ A เข้า general กับ random, B เข้า general, C เข้า random, D เข้า other ด้วย room:join (ให้มาแล้ว): ตรวจว่า ack มาครบ',
  ).toEqual([
    { ok: true, room: 'general' },
    { ok: true, room: 'random' },
    { ok: true, room: 'general' },
    { ok: true, room: 'random' },
    { ok: true, room: 'other' },
  ]);

  const toB = collect<string>(b, 'chat:left');
  const toC = collect<string>(c, 'chat:left');
  const toD = collect<string>(d, 'chat:left');
  a.disconnect();

  await vi.waitFor(() => {
    expect(
      toB,
      '\n→ B ควรได้ chat:left ของ a หนึ่งครั้ง: ฟัง disconnecting (ห้องยังอยู่) วนทุกห้องของ client.rooms และส่ง client.data.name ไม่ใช่ id',
    ).toEqual(['a']);
  }, { timeout: 4000 });
  await vi.waitFor(() => {
    expect(
      toC,
      '\n→ C อยู่ random ซึ่งเป็นอีกห้องของ A จึงควรได้ chat:left ด้วย: วนทุกห้อง ไม่ใช่ห้องแรกห้องเดียว',
    ).toEqual(['a']);
  }, { timeout: 4000 });
  console.log('B ได้ chat:left:', toB, ' C ได้:', toC);
  expect(toD, '\n→ D อยู่ other ไม่ใช่ห้องของ A จึงไม่ควรได้ chat:left: ส่งเข้าห้องของสายนี้ ไม่ใช่ส่งหาทุกคน').toEqual([]);
});
