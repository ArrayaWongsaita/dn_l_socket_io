// check ของบท 51 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 51
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson51Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const peers: Awaited<ReturnType<typeof connectTo>>[] = [];

beforeEach(async () => {
  server = await startLesson(Lesson51Module);
  useLesson.getState().connect(server.url, 'a');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า /lesson51 ด้วยชื่อ a: ตรวจชื่อ namespace ใน server กับ client ให้ตรงกัน').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  vi.restoreAllMocks();
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  for (const peer of peers.splice(0)) peer.disconnect();
  await server.close();
});

it('ตัวอย่าง: join เข้าห้องแล้วจำห้องไว้', async () => {
  const ack = await useLesson.getState().join('general');
  expect(ack, '\n→ join ควรได้ ack จาก room:join ว่า { ok: true, room: general }: ตรวจ handler room:join ของ server').toEqual({ ok: true, room: 'general' });
  expect(useLesson.getState().room, '\n→ join ควรจำห้องที่เข้าไว้ใน state room เพื่อใช้ตอนต่อใหม่').toBe('general');
  console.log('join ได้:', ack);
});

exercise(1, 'กลับเข้าห้องเดิมหลังต่อใหม่', async () => {
  const a = useLesson.getState().socket!;
  await useLesson.getState().join('general');
  const oldId = a.id;
  const messages = collect<{ from: string; text: string }>(a, 'chat:message');

  a.io.engine.close(); // ปิด engine ตรง ๆ ไม่ใช่ disconnect() เพื่อให้ Socket.IO ต่อใหม่เอง
  await vi.waitFor(() => {
    expect(a.connected && a.id !== oldId, '\n→ หลังปิด engine สายควรหลุดแล้วต่อใหม่เองจนได้ id ใหม่: client ต้องไม่ปิด reconnection').toBe(true);
  }, { timeout: 4000 });

  await vi.waitFor(async () => {
    const rooms = await a.timeout(4000).emitWithAck('room:list');
    expect(rooms, '\n→ หลังต่อใหม่ A ควรกลับเข้าห้อง general: ฟัง event connect ด้วย on (ไม่ใช่ once) แล้ว emit room:join ด้วยห้องเดิม').toContain('general');
  }, { timeout: 4000 });

  const b = await connectTo(server.url, '/lesson51', undefined, { name: 'b' });
  peers.push(b);
  b.emit('chat:send', { room: 'general', text: 'ยังอยู่ไหม' });
  await vi.waitFor(() => {
    expect(messages, '\n→ B ส่ง chat:send เข้า general แล้ว A ควรได้ chat:message: ตรวจว่ากลับเข้าห้องด้วยห้องเดิมก่อน B ส่ง').toEqual([{ from: 'b', text: 'ยังอยู่ไหม' }]);
  }, { timeout: 4000 });
  console.log('หลัง reconnect ได้ chat:message:', messages);
});
