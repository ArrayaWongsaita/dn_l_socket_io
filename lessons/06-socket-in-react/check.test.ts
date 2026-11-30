// check ของบท 06 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 06
import { readFileSync } from 'node:fs';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson06Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
const source = readFileSync(new URL('./client.ts', import.meta.url), 'utf8');
const pending = (n: number) => new RegExp(`^\\s*todo\\(\\s*${n}\\s*\\)`, 'm').test(source);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened = new Set<Socket>();
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson06Module);
});
afterEach(() => {
  const socket = useLesson.getState().socket;
  if (socket) opened.add(socket);
  for (const socket of opened) socket.close();
  opened.clear();
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

// ต่อสายของ check เอง เพื่อให้ตัวอย่างและข้ออื่นรันได้แม้ยังไม่ได้ทำข้อ 1
async function probe() {
  const socket = await connectTo(server.url, '/lesson06');
  opened.add(socket);
  return socket;
}

async function start() {
  if (pending(1)) {
    const fixture = await probe();
    fixture.disconnect();
    useLesson.setState({ socket: fixture });
  }
  const stop = useLesson.getState().start(server.url);
  const socket = useLesson.getState().socket;
  if (socket) opened.add(socket);
  expect(socket, 'start ควรเก็บ socket ลง state (ตรวจการ set ค่า socket ในข้อ 1)').toBeTruthy();
  return { socket: socket!, stop };
}

const until = { timeout: 2500 };
const count = (socket: Socket, event: string) => socket.listeners(event).length;

it('ตัวอย่าง: askOnline ถาม server ว่าต่ออยู่กี่สาย', async () => {
  useLesson.setState({ socket: await probe() });
  const online = await useLesson.getState().askOnline();
  console.log('askOnline ได้:', online);
  expect(online, 'มีสายของตัวที่ถามสายเดียว server ควรตอบ 1 (ส่ง event online หรือยัง?)').toBe(1);
});

it('ตัวอย่างที่ผิด: effect ที่ติด listener ซ้ำโดยไม่ cleanup', async () => {
  const socket = await probe();
  socket.disconnect();
  const welcomes: string[] = [];
  const effect = () => {
    socket.on('welcome', (message: string) => welcomes.push(message));
    socket.connect();
  };
  effect();
  effect();
  await vi.waitFor(() => {
    expect(welcomes, 'ติด listener ซ้ำสองตัว บนสายเดียว welcome จึงขึ้นสองครั้ง').toHaveLength(2);
  }, until);
  console.log('ไม่มี cleanup: listener ของ welcome มี', count(socket, 'welcome'), 'ตัว');
  console.log('ไม่มี cleanup: welcome ขึ้น', welcomes.length, 'ครั้ง');
});

exercise(1, 'start สร้าง socket ของ lesson06 ที่ยังไม่ต่อเอง', async () => {
  const { socket } = await start();
  const namespace = (socket as unknown as { nsp: string }).nsp;
  expect(namespace, 'socket ควรอยู่ใน /lesson06 (ถ้าได้ "/" ดูท้าย URL ที่ส่งให้ io())').toBe('/lesson06');
  expect(socket.active, 'socket ยังไม่ควรเริ่มต่อเอง (ดู option ตัวที่สองของ io())').toBe(false);
  useLesson.getState().connect();
  await vi.waitFor(() => {
    expect(socket.connected, 'พอเรียก connect แล้วควรต่อติด (ดู namespace และ URL ของ server)').toBe(true);
  }, until);
});

exercise(2, 'start ติด listener ครบสาม event และอัปเดต state', async () => {
  const { socket } = await start();
  expect(count(socket, 'connect'), "ควรมี listener ของ 'connect' 1 ตัว (ดูชื่อ event และ onConnect)").toBe(1);
  expect(count(socket, 'disconnect'), "ควรมี listener ของ 'disconnect' 1 ตัว (ดูชื่อ event และ onDisconnect)").toBe(1);
  expect(count(socket, 'welcome'), "ควรมี listener ของ 'welcome' 1 ตัว (ดูชื่อ event และ onWelcome)").toBe(1);

  useLesson.getState().connect();
  await vi.waitFor(() => {
    const { connected, welcomes } = useLesson.getState();
    expect(connected, 'ต่อติดแล้ว connected ควรเป็น true (ส่ง onConnect ให้ on หรือยัง?)').toBe(true);
    expect(welcomes, 'ควรเก็บ welcome จาก server 1 ข้อความ (ตรวจชื่อ event และ callback)').toHaveLength(1);
  }, until);
  socket.disconnect();
  expect(useLesson.getState().connected, 'ตัดสายแล้ว connected ควรเป็น false (ตรวจ listener disconnect)').toBe(false);
});

exercise(3, 'cleanup ถอด listener ของบทและตัดสายเมื่อ effect เริ่มใหม่', async () => {
  const first = await start();
  const other = () => {};
  first.socket.on('connect', other);
  first.stop();
  expect(first.socket.listeners('connect'), 'cleanup ต้องเหลือ listener ของ log ไว้ (ส่งฟังก์ชันตัวเดิมให้ off หรือยัง?)').toEqual([other]);
  expect(count(first.socket, 'disconnect') + count(first.socket, 'welcome'), 'cleanup ต้องถอด listener ของ disconnect และ welcome ด้วย').toBe(0);

  const second = await start();
  const welcomes = collect<string>(second.socket, 'welcome');
  useLesson.getState().connect();
  await vi.waitFor(() => {
    expect(welcomes, 'หลังเริ่มใหม่ควรได้รับ welcome ครั้งเดียว (ตรวจว่าต่อและ cleanup ครบ)').toHaveLength(1);
    if (!pending(2)) {
      expect(useLesson.getState().welcomes, 'store ควรเก็บ welcome แค่ครั้งเดียวหลังเริ่มใหม่ (ตรวจ listener ซ้ำ)').toHaveLength(1);
    }
  }, until);
  expect(await useLesson.getState().askOnline(), 'หลังเริ่มรอบใหม่ server ควรเห็นสายเดียว (รอบแรกยังต่อค้างหรือเปล่า?)').toBe(1);

  second.stop();
  expect(second.socket.connected, 'cleanup ควรตัดสาย (เรียก disconnect หรือยัง?)').toBe(false);
  expect(useLesson.getState().socket, 'หลัง cleanup state ควรคืนค่า socket เป็น null').toBeNull();
  const onlineProbe = await probe();
  await vi.waitFor(async () => {
    const online = await onlineProbe.timeout(500).emitWithAck('online');
    expect(online, 'หลัง cleanup server ควรเหลือแค่สายของตัวที่ถาม (ตรวจ disconnect)').toBe(1);
  }, until);
});
