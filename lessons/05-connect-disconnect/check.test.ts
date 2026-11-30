// check ของบท 05 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 05
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { io, type ManagerOptions, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson05Module, { Lesson05Gateway } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts', 'server.ts']);
const initialState = useLesson.getState();
const opened: Socket[] = [];
const restartApps = new Set<INestApplication>();
const retryOptions = {
  transports: ['websocket'],
  reconnectionDelay: 100,
  reconnectionDelayMax: 200,
  randomizationFactor: 0,
} satisfies Partial<ManagerOptions>;
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson05Module);
});
afterEach(async () => {
  useLesson.getState().dispose();
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.setState(initialState, true);
  await Promise.all([...restartApps].map(closeRestartApp));
});
afterAll(() => server.close());

// socket แยกสำหรับตรวจ gateway โดยไม่ต้องทำข้อฝั่ง client
function lessonSocket(): Socket {
  const socket = io(`${server.url}/lesson05`, {
    forceNew: true,
    transports: ['websocket'],
    autoConnect: false,
    reconnection: false,
  });
  opened.push(socket);
  return socket;
}

function prepareStore(url = server.url): Socket {
  useLesson.getState().prepare(url, retryOptions);
  return useLesson.getState().socket!;
}

async function connectStore(socket: Socket): Promise<void> {
  const connected = waitFor(socket, 'connect', 2000);
  useLesson.getState().connect();
  await connected;
}

// รอจนเงื่อนไขเป็นจริง (เช็กทุก 20 ms) ไม่เกินเวลาที่กำหนด
async function until(ok: () => boolean, timeoutMs = 2000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (!ok() && Date.now() < deadline) await sleep(20);
  return ok();
}

// เปิด Nest app บนพอร์ตว่าง แล้วใช้พอร์ตเดิมตอนเปิดใหม่
async function openOn(port: number): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [Lesson05Module] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  restartApps.add(app);
  await app.listen(port, '127.0.0.1');
  return app;
}

async function closeRestartApp(app: INestApplication): Promise<void> {
  await app.close();
  restartApps.delete(app);
}

it('ตัวอย่าง: kick-me ให้ server ตัดสายเรา แล้ว client ไม่ต่อใหม่เอง', async () => {
  const socket = prepareStore();
  await connectStore(socket);
  const disconnect = waitFor<string>(socket, 'disconnect', 2000);
  useLesson.getState().kick();

  const reason = await disconnect;
  console.log('kick-me แล้ว client ได้ reason:', reason);
  expect(reason, "ฝั่ง client ควรได้ 'io server disconnect' เมื่อ gateway ตัดสายจาก event 'kick-me'").toBe('io server disconnect');

  await sleep(800);
  console.log('ต่อใหม่เองไหม:', socket.connected);
  expect(socket.connected, 'ถ้า server ตั้งใจตัดสาย client จะรอให้เรียก connect() เอง').toBe(false);
});

it('ตัวอย่าง: askStatus ถาม gateway ว่าตอนนี้ใครต่ออยู่', async () => {
  const socket = prepareStore();
  await connectStore(socket);
  const result = await useLesson.getState().askStatus();
  expect(result, "ถามสถานะแล้วควรได้ ack (ดูว่าชื่อ event เป็น 'status' ตรงกับ gateway ไหม)").toBe('ok');

  const { status } = useLesson.getState();
  const gateway = server.app.get(Lesson05Gateway);
  console.log('askStatus ได้ online กี่คน:', status?.online.length);
  expect(status, 'store ควรเก็บทั้ง online และ left จาก ack (เรียก set หลังรอคำตอบหรือยัง?)').toEqual({
    online: [...gateway.online],
    left: gateway.left.slice(-5),
  });
});

it('reconnect เอง: ปิด server แล้วเปิดใหม่ที่พอร์ตเดิม (ต่างจาก WebSocket ดิบในบท 03)', async () => {
  const first = await openOn(0);
  const url = await first.getUrl();
  const port = Number(new URL(url).port);
  const socket = prepareStore(url);
  const seen: string[] = [];
  socket.on('connect', () => seen.push('connect'));
  socket.on('disconnect', (reason) => seen.push(`disconnect (${reason})`));
  socket.io.on('reconnect_attempt', (n) => seen.push(`ลอง ${n}`));
  await connectStore(socket);
  const before = socket.id;

  await closeRestartApp(first);
  await sleep(450);
  await openOn(port);
  const back = await until(() => socket.connected, 3000);
  console.log('ลำดับ:', seen.join(' → '));
  console.log('id ก่อนหลุด:', before, ' id หลังต่อใหม่:', socket.id);
  expect(back, 'Socket.IO ควรต่อใหม่เองเมื่อ server กลับมาที่พอร์ตเดิม (เปิด reconnection ไว้หรือยัง?)').toBe(true);
  expect(socket.id, "ตอนต่อติดอีกครั้งควรได้ id ใหม่ (รอ 'connect' ของ socket ก่อนอ่าน id)").not.toBe(before);
});

exercise(1, 'handleConnection จำ id ของคนที่ต่อเข้ามา', async () => {
  const gateway = server.app.get(Lesson05Gateway);
  const socket = lessonSocket();
  const connected = waitFor(socket, 'connect', 2000);
  socket.connect();
  await connected;
  await until(() => gateway.online.has(socket.id!));
  expect([...gateway.online], 'online ควรมี id ของ socket ที่เพิ่งต่อติด (ถ้าว่าง: ชื่อ method ต้องเป็น handleConnection ตรงทุกตัวอักษร และเก็บ client.id ไม่ใช่ตัว client)').toContain(socket.id);
});

exercise(2, 'handleDisconnect เอา id ออก และจำ reason', async () => {
  const gateway = server.app.get(Lesson05Gateway);
  const leaver = lessonSocket();
  const kicked = lessonSocket();
  const connected = Promise.all([waitFor(leaver, 'connect', 2000), waitFor(kicked, 'connect', 2000)]);
  leaver.connect();
  kicked.connect();
  await connected;
  const ids = { leaver: leaver.id!, kicked: kicked.id! };

  // ใส่ id ไว้ก่อน เพื่อให้ข้อนี้ตรวจการลบได้แม้ยังไม่ได้ทำข้อ 1
  const survivor = 'still-online';
  gateway.online.add(ids.leaver);
  gateway.online.add(ids.kicked);
  gateway.online.add(survivor);
  try {
    leaver.disconnect();
    kicked.emit('kick-me');
    const mine = () => gateway.left.filter((entry) => entry.id === ids.leaver || entry.id === ids.kicked);
    await until(() => mine().length >= 2);
    console.log('handleDisconnect จำไว้ว่า:', mine().map((entry) => entry.reason).join(', '));

    expect(mine(), 'left ควรมี { id, reason } ของทั้ง 2 socket ที่หลุด (ถ้าว่าง: ชื่อ method ต้องเป็น handleDisconnect และ push ลง left)').toHaveLength(2);
    expect(
      mine().find((entry) => entry.id === ids.leaver)?.reason,
      "socket ที่ตัดเองควรมี reason 'client namespace disconnect' (ถ้าได้ undefined: reason คือค่าตัวที่สองของ handleDisconnect)",
    ).toBe('client namespace disconnect');
    expect(
      mine().find((entry) => entry.id === ids.kicked)?.reason,
      "socket ที่ server ตัดควรมี reason 'server namespace disconnect' (ใช้ reason ที่ Nest ส่งมาโดยตรงหรือยัง?)",
    ).toBe('server namespace disconnect');
    expect(gateway.online.has(ids.leaver) || gateway.online.has(ids.kicked), 'คนที่หลุดแล้วไม่ควรอยู่ใน online อีก (ลบ client.id ออกจาก Set หรือยัง?)').toBe(false);
    expect(gateway.online.has(survivor), 'คนที่ยังต่ออยู่ควรอยู่ใน online (ลบเฉพาะ id ของคนที่หลุด)').toBe(true);
  } finally {
    gateway.online.delete(ids.leaver);
    gateway.online.delete(ids.kicked);
    gateway.online.delete(survivor);
  }
});

exercise(3, 'รายงานตอนต่อติดและตอนหลุด พร้อม reason', async () => {
  const socket = prepareStore();
  await connectStore(socket);
  const id = socket.id;
  expect(
    useLesson.getState().reports,
    `ต่อติดแล้วควรได้ ['connect ${id}'] (ฟัง event 'connect' และอ่าน socket.id ข้างใน handler หรือยัง?)`,
  ).toEqual([`connect ${id}`]);

  useLesson.getState().disconnect();
  const previousReports = useLesson.getState().reports;
  expect(
    previousReports,
    "เราเรียก disconnect() เอง จึงควรมี 'disconnect io client disconnect' ขึ้นก่อน (ดูชื่อ event และใช้ reason ที่ส่งมา)",
  ).toEqual(['disconnect io client disconnect', `connect ${id}`]);

  await connectStore(socket);
  expect(
    useLesson.getState().reports,
    "กดต่อใหม่แล้วควรมีรายงาน connect พร้อม id ใหม่อีกหนึ่งบรรทัด (ใช้ on เพื่อฟังทุกครั้งหรือยัง?)",
  ).toEqual([`connect ${socket.id}`, ...previousReports]);

  const kicked = waitFor(socket, 'disconnect', 2000);
  useLesson.getState().kick();
  await kicked;
  const { reports } = useLesson.getState();
  console.log('ข้อ 3 รายงาน:', reports.join(' | '));
  expect(reports[0], 'เมื่อ server ตัดสายควรรายงานเหตุผลจาก event (ใช้ reason ที่ได้รับทุกครั้งหรือยัง?)').toBe('disconnect io server disconnect');
});

exercise(4, 'รายงานการลองต่อใหม่ และตอนต่อใหม่ได้', async () => {
  const first = await openOn(0);
  const url = await first.getUrl();
  const port = Number(new URL(url).port);
  const socket = prepareStore(url);
  let attempted = 0;
  let succeeded = 0;
  socket.io.on('reconnect_attempt', (n) => { attempted = n; });
  socket.io.on('reconnect', (n) => { succeeded = n; });
  await connectStore(socket);

  await closeRestartApp(first);
  await until(() => attempted >= 2);
  const firstReports = useLesson.getState().reports;
  expect(
    firstReports,
    "ควรได้ 'reconnect_attempt 1' ตอนลองต่อใหม่ครั้งแรก (ฟัง event ของ Manager ที่ socket.io หรือยัง?)",
  ).toContain('reconnect_attempt 1');
  expect(attempted, 'ตอน server ปิดควรลองต่อใหม่อย่างน้อย 2 ครั้ง (ดูการตั้ง reconnection ของ Manager)').toBeGreaterThanOrEqual(2);
  expect(
    firstReports.find((line) => line.startsWith('reconnect_attempt ')),
    'รายงานการลองครั้งล่าสุดควรมีเลขที่ Manager ส่งมา (ใช้เลขจาก callback ทุกครั้งหรือยัง?)',
  ).toBe(`reconnect_attempt ${attempted}`);

  await openOn(port);
  await until(() => socket.connected && succeeded > 0, 3000);
  const { reports } = useLesson.getState();
  console.log('ข้อ 4 รายงาน:', reports.join(' | '));
  expect(socket.connected && succeeded > 0, 'ควรต่อใหม่ได้หลัง server กลับมาที่พอร์ตเดิม (รอให้ Socket ต่อติดแล้วหรือยัง?)').toBe(true);
  expect(
    reports,
    `ต่อใหม่ได้แล้วควรมี 'reconnect ${succeeded}' (ฟัง event 'reconnect' ที่ socket.io และใช้เลขที่ handler ได้รับ)`,
  ).toContain(`reconnect ${succeeded}`);
});
