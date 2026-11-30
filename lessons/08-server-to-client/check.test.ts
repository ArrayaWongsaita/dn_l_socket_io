// check ของบท 08 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 08
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson08Module, { type HelloReply, replyTo, type Welcome, welcomeFor } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
const initialState = useLesson.getState();
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
let stopStore: (() => void) | undefined;
let tiny: Awaited<ReturnType<typeof tinyServer>> | undefined;

beforeAll(async () => {
  server = await startLesson(Lesson08Module);
});
afterEach(async () => {
  stopStore?.();
  stopStore = undefined;
  opened.splice(0).forEach((socket) => socket.close());
  await tiny?.close();
  tiny = undefined;
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

// ต่อเข้า gateway ของบท; setup รันก่อนเริ่มต่อ (ฟังไว้ก่อน จึงไม่พลาด event ที่ server ส่งมาทันที)
async function lessonSocket(setup?: (socket: Socket) => void): Promise<Socket> {
  const socket = await connectTo(server.url, '/lesson08', setup);
  opened.push(socket);
  return socket;
}

// เริ่ม store เหมือนหน้าเว็บ: start ก่อน (ติดตัวฟัง) แล้วค่อย connect
async function startStore(url: string): Promise<Socket> {
  stopStore = useLesson.getState().start(url);
  const { socket, connect } = useLesson.getState();
  expect(socket, 'start ควรเก็บ socket ลง state ก่อนเรียก connect').not.toBeNull();
  const connected = waitFor(socket!, 'connect', 3000);
  connect();
  await connected;
  return socket!;
}

// ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา (แล้วคืนว่าเป็นจริงไหม)
async function until(condition: () => boolean, timeoutMs = 1000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

// server จิ๋วของ check เอง (ไม่ใช่ gateway ของบท จึงไม่ต้องรอข้อ 1-2):
// ส่ง welcome ตอนต่อติด, ตอบ hello ด้วย hello:reply และจดทุก event ที่ได้รับ
async function tinyServer() {
  const http = createServer();
  const io = new Server(http);
  const received: { event: string; args: unknown[] }[] = [];
  io.of('/lesson08').on('connection', (s) => {
    s.onAny((event: string, ...args: unknown[]) => received.push({ event, args }));
    s.on('hello', (body: { name?: unknown }) => {
      if (body?.name !== 'ไม่ตอบ') s.emit('hello:reply', replyTo(body));
    });
    s.emit('welcome', welcomeFor(s.id));
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  return { url, received, close: () => io.close() };
}

it('ตัวอย่าง: whoami ตอบด้วย client.emit ไปที่ socket ที่ถามเท่านั้น', async () => {
  const alice = await startStore(server.url);
  const bob = await lessonSocket();
  const aliceGot = collect(alice, 'whoami:reply');
  const bobGot = collect(bob, 'whoami:reply');
  useLesson.getState().askWhoami();
  await until(() => aliceGot.length > 0);
  await sleep(200);
  console.log('id ของ alice:', alice.id);
  console.log('alice ได้:', aliceGot);
  console.log('bob ได้:', bobGot);
  expect(aliceGot, "แท็บที่ส่ง whoami ควรได้ 'whoami:reply' พร้อม id ของตัวเอง").toEqual([{ id: alice.id }]);
  expect(useLesson.getState().myId, "myId ควรมาจากข้อมูลใน 'whoami:reply'").toBe(alice.id);
  expect(bobGot, 'bob ไม่ได้ถาม คำตอบควรส่งด้วย emit ของ socket คนถามเท่านั้น').toEqual([]);
});

it('ตัวอย่าง: start ฟัง welcome ไว้ก่อนต่อ แล้ว stop() เลิกฟัง', async () => {
  tiny = await tinyServer();
  const socket = await startStore(tiny.url);
  await until(() => useLesson.getState().welcome !== null);
  const welcome = useLesson.getState().welcome;
  console.log('start ได้ welcome:', welcome);
  console.log("ก่อน stop() listener ของ 'welcome' มี:", socket.listeners('welcome').length);
  expect(welcome, "welcome มาทันทีตอนต่อ ต้องฟัง 'welcome' ไว้ก่อน connect()").toEqual(welcomeFor(socket.id!));

  stopStore?.();
  stopStore = undefined;
  console.log("หลัง stop() เหลือ:", socket.listeners('welcome').length);
  expect(socket.listeners('welcome'), 'เลิกฟัง welcome ด้วย off และฟังก์ชันตัวเดิม').toEqual([]);
  expect(socket.listeners('whoami:reply'), 'ตอนออกจากหน้าให้ถอดตัวฟัง whoami:reply ด้วย').toEqual([]);
  expect(socket.connected, 'stop() ควรตัดการเชื่อมต่อของหน้านี้').toBe(false);
});

exercise(1, "handleConnection ส่ง 'welcome' หา socket ที่เพิ่งต่อเข้ามาตัวเดียว", async () => {
  let aliceGot: Welcome[] = [];
  const alice = await lessonSocket((s) => {
    aliceGot = collect(s, 'welcome');
  });
  const arrived = await until(() => aliceGot.length > 0);
  expect(arrived, "socket ที่เพิ่งต่อควรได้ event 'welcome' (ถ้าไม่ได้อะไรเลย ดูว่าเรียก client.emit ใน handleConnection และสะกด 'welcome' ตรงทุกตัวอักษร)").toBe(true);
  expect(aliceGot[0], 'ข้อมูลของ welcome ควรเป็น welcomeFor(client.id) ของ socket ที่ต่อเข้ามา (ถ้าได้ undefined แปลว่ายังไม่ได้ส่งข้อมูลเป็นตัวที่สอง)').toEqual(welcomeFor(alice.id!));

  let bobGot: Welcome[] = [];
  const bob = await lessonSocket((s) => {
    bobGot = collect(s, 'welcome');
  });
  await until(() => bobGot.length > 0);
  await sleep(200);
  console.log('alice ได้ welcome:', aliceGot);
  console.log('bob ได้ welcome:', bobGot);
  expect(bobGot, 'bob ต่อทีหลังก็ควรได้ welcome ของตัวเอง (id ของ bob)').toEqual([welcomeFor(bob.id!)]);
  expect(aliceGot, 'alice ควรได้ welcome ครั้งเดียว: คนที่ต่อทีหลังไม่ทำให้คนเก่าได้ซ้ำ (ส่งด้วย emit ของ client ที่เพิ่งต่อเท่านั้น)').toEqual([welcomeFor(alice.id!)]);

  // ฟังช้าไป: ต่อติดแล้วค่อยฟัง welcome ที่ server ส่งมาตอนต่อติดผ่านไปแล้ว ไม่มีใครเก็บไว้ให้
  const late = await lessonSocket();
  await sleep(200);
  const lateGot = collect(late, 'welcome');
  await sleep(200);
  console.log('ต่อติดแล้วค่อยฟัง (ช้าไป 200 ms) ได้ welcome:', lateGot);
  expect(lateGot, 'ตัวฟังที่ติดทีหลังไม่ควรได้ welcome ที่ server ส่งไปแล้ว').toEqual([]);
});

exercise(2, "gateway รับ 'hello' แล้วตอบ 'hello:reply' กลับไปที่คนส่งคนเดียว", async () => {
  const alice = await lessonSocket();
  const bob = await lessonSocket();
  const aliceGot = collect<HelloReply>(alice, 'hello:reply');
  const bobGot = collect<HelloReply>(bob, 'hello:reply');
  alice.emit('hello', { name: 'อลิซ' });
  const arrived = await until(() => aliceGot.length > 0);
  expect(arrived, "ส่ง 'hello' แล้วควรได้ event 'hello:reply' กลับมา (ถ้าไม่มี: ติด @SubscribeMessage('hello') หรือยัง, สะกด 'hello:reply' ตรงไหม, และส่งด้วย client.emit ไม่ใช่ return ซึ่งเป็นเรื่องบท 09)").toBe(true);
  expect(aliceGot[0], 'ข้อมูลควรเป็น replyTo(body) ของสิ่งที่ส่งมา (ถ้าได้ "ใครก็ไม่รู้" ดูว่าติด @MessageBody() หน้า body แล้ว)').toEqual(replyTo({ name: 'อลิซ' }));
  await sleep(200);
  console.log('alice ส่ง hello แล้ว alice ได้:', aliceGot);
  console.log('bob (ไม่ได้ส่ง) ได้:', bobGot);
  expect(bobGot, 'bob ไม่ได้ส่ง hello จึงไม่ควรได้ hello:reply (คำตอบต้องไปที่ socket ของคนส่งเท่านั้น)').toEqual([]);
  expect(aliceGot.length, 'alice ควรได้คำตอบครั้งเดียวต่อหนึ่ง hello').toBe(1);
});

exercise(3, "sayHello ส่ง 'hello' แล้วคืนข้อมูลของ 'hello:reply' ที่กลับมา", async () => {
  tiny = await tinyServer();
  const socket = await startStore(tiny.url);
  const { sayHello } = useLesson.getState();
  const otherReplies = collect<HelloReply>(socket, 'hello:reply');
  const originalListeners = [...socket.listeners('hello:reply')];
  let listeningBeforeSend = false;
  socket.onAnyOutgoing((event) => {
    if (event === 'hello') {
      listeningBeforeSend = socket.listeners('hello:reply').length === originalListeners.length + 1;
    }
  });

  let result: unknown;
  let settled = false;
  void sayHello('บ๊อบ').then((reply) => { result = reply; }, (error) => { result = error; })
    .finally(() => { settled = true; });
  await until(() => settled, 3000);
  console.log('server จิ๋วได้รับ:', JSON.stringify(tiny.received));
  console.log('sayHello ได้:', result);
  expect(tiny.received, "sayHello ควรส่ง event 'hello' พร้อม { name } หนึ่งครั้ง (ตรวจชื่อ event และรูปข้อมูล)").toEqual([{ event: 'hello', args: [{ name: 'บ๊อบ' }] }]);
  expect(listeningBeforeSend, "ติดตัวฟัง 'hello:reply' ให้ตรงชื่อก่อน emit 'hello'").toBe(true);
  const expected = replyTo({ name: 'บ๊อบ' });
  expect(result, "sayHello ควรคืนข้อมูลของ 'hello:reply' (ตรวจชื่อ event และส่งข้อมูลให้ resolve)").toEqual(expected);
  expect(useLesson.getState().reply, 'state reply ควรเป็นข้อความที่ server ตอบกลับมา').toBe(expected.text);
  expect(otherReplies, 'ตัวฟังอื่นของ hello:reply ควรยังได้ข้อมูลตามเดิม').toEqual([expected]);
  expect(socket.listeners('hello:reply'), 'เมื่อได้คำตอบ ให้ off เฉพาะตัวฟังที่ติดไว้ในครั้งนี้').toEqual(originalListeners);

  // server เงียบ: ต้อง reject ภายในราว 2 วินาที ไม่ค้างตลอดไป
  let quiet: 'ยังค้าง' | 'ได้คำตอบ' | 'reject' = 'ยังค้าง';
  void sayHello('ไม่ตอบ').then(() => { quiet = 'ได้คำตอบ'; }, () => { quiet = 'reject'; });
  const quietSettled = await until(() => quiet !== 'ยังค้าง', 3000);
  expect(quietSettled ? quiet : 'ยังค้าง (ไม่ reject ภายใน 3 วินาที)', 'server เงียบควร reject ภายใน 2 วินาที (ตรวจ setTimeout กับ reject)').toBe('reject');
  expect(socket.listeners('hello:reply'), 'หมดเวลาแล้วให้ off เฉพาะตัวฟังของคำขอนี้').toEqual(originalListeners);
  expect(useLesson.getState().reply, 'เมื่อหมดเวลา หน้าเว็บควรแสดงข้อความว่าไม่มีคำตอบ').toContain('ไม่มี hello:reply ใน 2 วินาที');

  // ตัดสายระหว่างรอคำตอบ: promise ต้องไม่ค้าง และตัวฟังของคำขอนี้ต้องถูกถอดออก
  let dropped: 'ยังค้าง' | 'ได้คำตอบ' | 'reject' = 'ยังค้าง';
  const startedWaiting = Date.now();
  void sayHello('ไม่ตอบ').then(() => { dropped = 'ได้คำตอบ'; }, () => { dropped = 'reject'; });
  expect(socket.listeners('hello:reply'), "ตอนรอคำตอบควรมีตัวฟัง 'hello:reply' ของคำขอนี้เพิ่มมาหนึ่งตัว").toHaveLength(originalListeners.length + 1);
  socket.disconnect();
  const droppedSettled = await until(() => dropped !== 'ยังค้าง', 3000);
  console.log('ตัดสายระหว่างรอ sayHello ได้:', droppedSettled ? dropped : 'ยังค้าง', `(${Date.now() - startedWaiting} ms)`);
  expect(droppedSettled ? dropped : 'ยังค้าง (ไม่จบภายใน 3 วินาที)', 'ตัดสายระหว่างรอคำตอบ promise ต้องไม่ค้าง: ปล่อยให้ timer 2 วินาทีพาไป reject').toBe('reject');
  expect(socket.listeners('hello:reply'), 'จบแล้วต้อง off ตัวฟังของคำขอนี้ แม้ socket จะถูกตัดไปแล้ว').toEqual(originalListeners);
  expect(useLesson.getState().reply, 'เมื่อตัดสายระหว่างรอ หน้าเว็บควรแสดงข้อความว่าไม่มีคำตอบ').toContain('ไม่มี hello:reply ใน 2 วินาที');
});
