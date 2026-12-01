// check ของบท 45 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson45Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const peers: Awaited<ReturnType<typeof connectTo>>[] = [];

beforeEach(async () => {
  server = await startLesson(Lesson45Module);
  useLesson.getState().connect(server.url, 'a');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson45 ด้วยชื่อ a').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  for (const peer of peers.splice(0)) peer.disconnect();
  await server.close();
});

it('ตัวอย่าง: เข้าห้อง general แล้ว who ตอบชื่อ a', async () => {
  const ack = await useLesson.getState().join('general').catch(() => undefined);
  expect(ack, '\n→ room:join (ให้มาแล้ว) ต้องตอบ ack { ok: true, room: "general" } ภายใน 4 วินาที').toEqual({ ok: true, room: 'general' });

  const who = await useLesson.getState().who().catch(() => undefined);
  expect(who, '\n→ who ควรตอบชื่อ a ที่ server เก็บไว้ใน socket.data.name จาก handshake.auth.name: ตรวจ handleConnection').toBe('a');

  console.log('room:join ได้:', ack);
  console.log('who ได้:', who);
});

exercise(1, 'ส่งข้อความให้ทุกคนในห้อง', async () => {
  const { socket: a, join, send } = useLesson.getState();
  const b = await connectTo(server.url, '/lesson45', undefined, { name: 'b' });
  const c = await connectTo(server.url, '/lesson45', undefined, { name: 'c' });
  peers.push(b, c);

  const aMessages = collect<{ from: string; text: string }>(a!, 'chat:message');
  const bMessages = collect<{ from: string; text: string }>(b, 'chat:message');
  const cMessages = collect<{ from: string; text: string }>(c, 'chat:message');

  const acks = await Promise.all([
    join('general'),
    b.timeout(4000).emitWithAck('room:join', 'general'),
    c.timeout(4000).emitWithAck('room:join', 'other'),
  ]).catch(() => undefined);
  expect(
    acks,
    '\n→ ก่อนส่ง ให้ A กับ B เข้า general และ C เข้า other ด้วย room:join (ให้มาแล้ว): ตรวจว่า ack มาครบทั้งสามคน',
  ).toEqual([{ ok: true, room: 'general' }, { ok: true, room: 'general' }, { ok: true, room: 'other' }]);

  send('general', 'hi');

  await vi.waitFor(() => {
    expect(
      aMessages,
      '\n→ A ผู้ส่งและอยู่ในห้อง general ควรได้ chat:message { from: "a", text: "hi" }: ใช้ this.server.to(body.room) ไม่ใช่ client.to ที่ข้ามคนส่ง และตรวจชื่อ event ให้ตรง',
    ).toEqual([{ from: 'a', text: 'hi' }]);
    expect(
      bMessages,
      '\n→ B อยู่ในห้อง general ควรได้ chat:message { from: "a", text: "hi" }: เลือกห้องของข้อความด้วย to(body.room) ก่อน emit',
    ).toEqual([{ from: 'a', text: 'hi' }]);
  }, { timeout: 4000 });

  await sleep(300);
  expect(
    cMessages,
    '\n→ C อยู่ห้อง other จึงไม่ควรได้ข้อความของ general: ถ้าได้แปลว่าส่งหาทุกคน ต้องเลือกห้องด้วย to(body.room) ก่อน emit',
  ).toHaveLength(0);

  console.log('A ได้ chat:message:', aMessages);
  console.log('B ได้ chat:message:', bMessages);
  console.log('C ได้ chat:message:', cMessages);
});
