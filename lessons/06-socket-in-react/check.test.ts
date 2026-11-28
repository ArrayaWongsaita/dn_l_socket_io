// check ของบท 06 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 06
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { askOnline, attach, createLessonSocket, type LessonHandlers, startSocket } from './client.ts';
import Lesson06Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson06Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// socket ของ check เอง: namespace lesson06 ยังไม่ต่อ และไม่ reconnect
function lessonSocket(): Socket {
  const socket = io(`${server.url}/lesson06`, { forceNew: true, autoConnect: false, reconnection: false });
  opened.push(socket);
  return socket;
}

// handlers ที่จดว่าแต่ละ event มากี่ครั้ง (แทน setState ของหน้าเว็บ)
function counting() {
  const seen = { connect: 0, disconnect: 0, welcome: [] as string[] };
  const handlers: LessonHandlers = {
    onConnect: () => seen.connect++,
    onDisconnect: () => seen.disconnect++,
    onWelcome: (message) => seen.welcome.push(message),
  };
  return { seen, handlers };
}

// จำนวน listener ของ event หนึ่งชื่อบน socket
const count = (socket: Socket, event: string) => socket.listeners(event).length;

// ต่อ socket อีกตัวไปถามว่า server มีสายต่ออยู่กี่สาย (รวมตัวที่ถามด้วย) รอจนตัวเลขนิ่ง
async function onlineNow(expected: number): Promise<number> {
  const probe = await connectTo(server.url, '/lesson06');
  opened.push(probe);
  let online = await askOnline(probe);
  for (let waited = 0; online !== expected && waited < 2000; waited += 50) {
    await sleep(50);
    online = await askOnline(probe);
  }
  return online;
}

it('ตัวอย่าง: askOnline ถาม server ว่าต่ออยู่กี่สาย', async () => {
  const probe = await connectTo(server.url, '/lesson06');
  opened.push(probe);
  const online = await askOnline(probe);
  console.log('askOnline ได้:', online);
  expect(online).toBe(1);
});

it('ตัวอย่างที่ผิด: effect ที่ไม่คืน cleanup แล้ว Strict Mode เรียกมันสองรอบ', async () => {
  const socket = lessonSocket();
  const welcomes: string[] = [];
  const effect = () => {
    socket.on('welcome', (message: string) => welcomes.push(message));
    socket.connect();
  }; // ไม่คืน cleanup
  effect(); // mount
  effect(); // Strict Mode: mount อีกรอบ (ไม่มี cleanup ให้เรียกก่อน)
  await waitFor(socket, 'connect', 2000);
  await sleep(300);
  console.log('ไม่มี cleanup: listener ของ welcome มี', count(socket, 'welcome'), 'ตัว');
  console.log('ไม่มี cleanup: welcome ขึ้น', welcomes.length, 'ครั้ง');
  expect(welcomes.length).toBe(2);
});

exercise(1, 'createLessonSocket สร้าง socket ของ lesson06 ที่ยังไม่ต่อเอง', async () => {
  const socket = createLessonSocket(server.url);
  expect(socket, 'createLessonSocket ควรคืน socket ที่ได้จาก io()').toBeTruthy();
  opened.push(socket);
  const namespace = (socket as unknown as { nsp: string }).nsp; // ชื่อ namespace ที่ socket นี้จะต่อ
  expect(namespace, 'socket ควรเป็นของ namespace /lesson06 (ถ้าได้ "/" แปลว่าลืมต่อชื่อ namespace ท้าย url ถ้าได้ชื่ออื่น ดูการสะกด)').toBe('/lesson06');
  await sleep(300);
  expect(socket.active, 'socket ยังไม่ควรเริ่มต่อเองก่อนมีคนเรียก connect() (ถ้าต่อเองแล้ว ดู option ตัวที่สองของ io())').toBe(false);
  socket.connect();
  await waitFor(socket, 'connect', 2000).catch(() => undefined);
  expect(socket.connected, 'พอเรียก socket.connect() แล้ว socket ควรต่อติด').toBe(true);
});

exercise(2, 'attach ติด listener ครบสาม event และ detach ถอดเฉพาะของตัวเอง', async () => {
  const socket = lessonSocket();
  const other = () => {}; // listener ของคนอื่นบน socket เดียวกัน (เช่น log ของหน้าเว็บ)
  socket.on('connect', other);
  const { seen, handlers } = counting();

  const detach = attach(socket, handlers);
  expect(count(socket, 'connect') - 1, "หลัง attach ควรมี listener ของ 'connect' เพิ่ม 1 ตัว (ได้ 0 ดูชื่อ event)").toBe(1);
  expect(count(socket, 'disconnect'), "หลัง attach ควรมี listener ของ 'disconnect' 1 ตัว (ได้ 0 ดูชื่อ event)").toBe(1);
  expect(count(socket, 'welcome'), "หลัง attach ควรมี listener ของ 'welcome' 1 ตัว (ได้ 0 ดูชื่อ event ที่ server ส่ง)").toBe(1);

  socket.connect();
  await waitFor(socket, 'connect', 2000);
  for (let waited = 0; seen.welcome.length === 0 && waited < 1000; waited += 20) await sleep(20);
  expect(seen.connect, 'ต่อติดแล้ว onConnect ควรถูกเรียก 1 ครั้ง').toBe(1);
  expect(seen.welcome, 'ต่อติดแล้ว onWelcome ควรได้ข้อความ welcome จาก server 1 ข้อความ').toHaveLength(1);

  detach();
  expect(socket.listeners('connect'), "detach ควรเหลือ listener ของคนอื่นไว้ (ถ้าหายไปด้วย แปลว่าเรียก off โดยไม่ส่งฟังก์ชัน: มันถอดทุกตัวของ event นั้น)").toEqual([other]);
  expect(count(socket, 'disconnect') + count(socket, 'welcome'), 'detach ควรถอด listener ของ disconnect และ welcome ออกด้วย').toBe(0);
  socket.disconnect();
  expect(seen.disconnect, 'detach แล้ว onDisconnect ไม่ควรถูกเรียกอีก (ถอดด้วยฟังก์ชันตัวเดียวกับที่ติดไว้หรือยัง?)').toBe(0);

  attach(socket, handlers)();
  expect(count(socket, 'welcome'), 'attach แล้ว detach อีกรอบ ควรไม่เหลือ listener ของ welcome ค้าง').toBe(0);
});

exercise(3, 'startSocket ต่อเอง และ cleanup เก็บกวาดครบ แม้ Strict Mode เรียกสองรอบ', async () => {
  const socket = lessonSocket();
  const { seen, handlers } = counting();

  const first = startSocket(socket, handlers); // mount
  first(); // Strict Mode: cleanup
  const cleanup = startSocket(socket, handlers); // mount อีกรอบ
  await waitFor(socket, 'connect', 2000).catch(() => undefined);
  expect(socket.connected, 'startSocket ควรสั่ง socket.connect() หลังติด listener').toBe(true);
  for (let waited = 0; seen.welcome.length === 0 && waited < 1000; waited += 20) await sleep(20);
  await sleep(200);
  expect(seen.welcome.length, 'welcome ควรขึ้นครั้งเดียว (ได้ 0: ยังไม่ได้ attach; ได้ 2: cleanup รอบแรกไม่ได้ถอด listener เลยซ้อนกัน)').toBe(1);

  cleanup(); // unmount
  expect(socket.connected, 'cleanup ควรตัดสายด้วย (ยังต่ออยู่: ลืม socket.disconnect())').toBe(false);
  expect(count(socket, 'connect') + count(socket, 'disconnect') + count(socket, 'welcome'), 'cleanup ควรถอด listener ทุกตัวที่ startSocket ติดไว้').toBe(0);
  expect(await onlineNow(1), 'หลัง cleanup server ควรเหลือแค่สายของตัวที่ถาม (สายของ startSocket ควรปิดแล้ว)').toBe(1);
});
