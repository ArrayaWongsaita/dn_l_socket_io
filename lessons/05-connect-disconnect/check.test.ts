// check ของบท 05 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 05
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { askStatus, watchReconnect, watchStatus } from './client.ts';
import Lesson05Module, { Lesson05Gateway } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson05Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// socket ของ check เอง: ต่อเข้า /lesson05 และต่อใหม่เองเร็วๆ (รอ 100 ms ก่อนลองครั้งแรก ไม่เกิน 200 ms)
function lessonSocket(url = server.url): Socket {
  const socket = io(`${url}/lesson05`, {
    forceNew: true,
    transports: ['websocket'],
    autoConnect: false,
    reconnectionDelay: 100,
    reconnectionDelayMax: 200,
    randomizationFactor: 0,
  });
  opened.push(socket);
  return socket;
}

// รอจนเงื่อนไขเป็นจริง (เช็กทุก 20 ms) ไม่เกินเวลาที่กำหนด แล้วคืนว่าเป็นจริงหรือไม่
async function until(ok: () => boolean, timeoutMs = 2000): Promise<boolean> {
  for (let waited = 0; !ok() && waited < timeoutMs; waited += 20) await sleep(20);
  return ok();
}

// เปิด Nest app ของบทนี้อีกตัวที่ปิดและเปิดใหม่บนพอร์ตเดิมได้ (ใช้ดู reconnect)
async function openOn(port: number): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [Lesson05Module] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.listen(port, '127.0.0.1');
  return app;
}

it('ตัวอย่าง: kick-me ให้ server ตัดสายเรา แล้ว client ไม่ต่อใหม่เอง', async () => {
  const socket = lessonSocket();
  socket.connect();
  await waitFor(socket, 'connect', 2000);
  const reason = waitFor<string>(socket, 'disconnect', 2000);
  socket.emit('kick-me');
  console.log('kick-me แล้ว client ได้ reason:', await reason);
  await sleep(600); // นานกว่า reconnectionDelay หลายเท่า
  console.log('ต่อใหม่เองไหม:', socket.connected);
  expect(socket.connected).toBe(false);
});

it('ตัวอย่าง: askStatus ถาม gateway ว่าตอนนี้ใครต่ออยู่', async () => {
  const socket = lessonSocket();
  socket.connect();
  await waitFor(socket, 'connect', 2000);
  const status = await askStatus(socket);
  console.log('askStatus ได้ online กี่คน:', status.online.length);
  expect(Array.isArray(status.online)).toBe(true);
});

it('reconnect เอง: ปิด server แล้วเปิดใหม่ที่พอร์ตเดิม (ต่างจาก WebSocket ดิบในบท 03)', async () => {
  const first = await openOn(0);
  const port = Number(new URL(await first.getUrl()).port);
  const socket = lessonSocket(`http://127.0.0.1:${port}`);
  const seen: string[] = [];
  socket.on('connect', () => seen.push('connect'));
  socket.on('disconnect', (reason) => seen.push(`disconnect (${reason})`));
  socket.io.on('reconnect_attempt', (n) => seen.push(`ลอง ${n}`));
  socket.connect();
  await waitFor(socket, 'connect', 2000);
  const before = socket.id;

  await first.close(); // server ล่ม
  await sleep(450); // client ลองต่อใหม่ไปหลายครั้ง แต่ยังไม่มีใครรับ
  const again = await openOn(port); // server กลับมาที่พอร์ตเดิม
  try {
    const back = await until(() => socket.connected, 3000);
    console.log('ลำดับ:', seen.join(' → '));
    console.log('id ก่อนหลุด:', before, ' id หลังต่อใหม่:', socket.id);
    expect(back, 'Socket.IO ควรต่อใหม่เองเมื่อ server กลับมา').toBe(true);
    expect(socket.id).not.toBe(before);
  } finally {
    socket.close();
    await again.close();
  }
});

exercise(1, 'handleConnection จำ id ของคนที่ต่อเข้ามา', async () => {
  const gateway = server.app.get(Lesson05Gateway);
  const socket = lessonSocket();
  socket.connect();
  await waitFor(socket, 'connect', 2000);
  await until(() => gateway.online.has(socket.id!), 1000);
  expect([...gateway.online], 'online ควรมี id ของ socket ที่เพิ่งต่อติด (ถ้าว่าง: ชื่อ method ต้องเป็น handleConnection ตรงทุกตัวอักษร และเก็บ client.id ไม่ใช่ตัว client)').toContain(socket.id);
});

exercise(2, 'handleDisconnect เอา id ออก และจำ reason', async () => {
  const gateway = server.app.get(Lesson05Gateway);
  const leaver = lessonSocket();
  const kicked = lessonSocket();
  leaver.connect();
  kicked.connect();
  await Promise.all([waitFor(leaver, 'connect', 2000), waitFor(kicked, 'connect', 2000)]);
  const ids = { leaver: leaver.id!, kicked: kicked.id! };

  leaver.disconnect(); // client ตัดเอง
  kicked.emit('kick-me'); // server ตัด
  const mine = () => gateway.left.filter((entry) => entry.id === ids.leaver || entry.id === ids.kicked);
  await until(() => mine().length >= 2, 2000);
  console.log('handleDisconnect จำไว้ว่า:', mine().map((entry) => entry.reason).join(', '));

  expect(mine(), 'left ควรมี { id, reason } ของทั้ง 2 socket ที่หลุด (ถ้าว่าง: ชื่อ method ต้องเป็น handleDisconnect และ push ลง left)').toHaveLength(2);
  expect(
    mine().find((entry) => entry.id === ids.leaver)?.reason,
    "socket ที่ตัดเองควรมี reason 'client namespace disconnect' (ถ้าได้ undefined: reason คือค่าตัวที่สองของ handleDisconnect)",
  ).toBe('client namespace disconnect');
  expect(mine().find((entry) => entry.id === ids.kicked)?.reason, "socket ที่ server ตัดควรมี reason 'server namespace disconnect'").toBe('server namespace disconnect');
  expect(gateway.online.has(ids.leaver) || gateway.online.has(ids.kicked), 'คนที่หลุดแล้วไม่ควรอยู่ใน online อีก (ลบ client.id ออกจาก Set หรือยัง?)').toBe(false);
});

exercise(3, 'watchStatus รายงานตอนต่อติดและตอนหลุด พร้อม reason', async () => {
  const socket = lessonSocket();
  const lines: string[] = [];
  watchStatus(socket, (line) => lines.push(line));
  socket.connect();
  await waitFor(socket, 'connect', 2000);
  const id = socket.id;
  await until(() => lines.length >= 1, 500);
  expect(lines, `ต่อติดแล้วควรได้ ['connect ${id}'] (ถ้าได้ 'connect undefined': อ่าน socket.id ข้างใน handler ของ 'connect' ไม่ใช่ก่อนต่อ)`).toEqual([`connect ${id}`]);

  socket.disconnect();
  await until(() => lines.length >= 2, 1000);
  console.log('watchStatus รายงาน:', lines.join(' | '));
  expect(lines[1], "เราเรียก socket.disconnect() เอง จึงควรได้ 'disconnect io client disconnect' (ดูชื่อ event 'disconnect' และใช้ reason ที่มันส่งมา)").toBe('disconnect io client disconnect');
});

exercise(4, 'watchReconnect รายงานการลองต่อใหม่ และตอนต่อใหม่ได้', async () => {
  const first = await openOn(0);
  const port = Number(new URL(await first.getUrl()).port);
  const socket = lessonSocket(`http://127.0.0.1:${port}`);
  const lines: string[] = [];
  watchReconnect(socket, (line) => lines.push(line));
  socket.connect();
  await waitFor(socket, 'connect', 2000);

  await first.close();
  await sleep(450);
  const again = await openOn(port);
  try {
    await until(() => lines.some((line) => /^reconnect \d+$/.test(line)), 3000);
    console.log('watchReconnect รายงาน:', lines.join(' | '));
    expect(lines[0], "ควรได้ 'reconnect_attempt 1' ตอนลองต่อใหม่ครั้งแรก (ถ้าไม่ได้อะไรเลย: event ของการต่อใหม่มาจาก socket.io ไม่ใช่ socket)").toBe('reconnect_attempt 1');
    const done = lines.find((line) => line.startsWith('reconnect '));
    const attempts = lines.filter((line) => line.startsWith('reconnect_attempt ')).length;
    expect(done, `ต่อใหม่ได้แล้วควรได้ 'reconnect ${attempts}' (จำนวนครั้งที่ลอง เป็นค่าแรกของ event 'reconnect')`).toBe(`reconnect ${attempts}`);
  } finally {
    socket.close();
    await again.close();
  }
});
