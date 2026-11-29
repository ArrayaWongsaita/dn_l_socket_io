// check ของบท 08 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 08
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { listenWelcome, sayHello } from './client.ts';
import Lesson08Module, { type HelloReply, replyTo, type Welcome, welcomeFor } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson08Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// ต่อเข้า gateway ของบท; setup รันก่อนเริ่มต่อ (ฟังไว้ก่อน จึงไม่พลาด event ที่ server ส่งมาทันที)
async function lessonSocket(setup?: (socket: Socket) => void): Promise<Socket> {
  const socket = await connectTo(server.url, '/lesson08', setup);
  opened.push(socket);
  return socket;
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
  const alice = await lessonSocket();
  const bob = await lessonSocket();
  const aliceGot = collect(alice, 'whoami:reply');
  const bobGot = collect(bob, 'whoami:reply');
  alice.emit('whoami');
  await until(() => aliceGot.length > 0);
  await sleep(200);
  console.log('id ของ alice:', alice.id);
  console.log('alice ได้:', aliceGot);
  console.log('bob ได้:', bobGot);
  expect(aliceGot).toEqual([{ id: alice.id }]);
  expect(bobGot).toEqual([]);
});

it('ตัวอย่าง: listenWelcome ฟัง welcome ไว้ก่อนต่อ แล้ว stop() เลิกฟัง', async () => {
  const tiny = await tinyServer();
  try {
    const shown: Welcome[] = [];
    let stop = () => {};
    const socket = await connectTo(tiny.url, '/lesson08', (s) => {
      stop = listenWelcome(s, (welcome) => shown.push(welcome));
    });
    opened.push(socket);
    await until(() => shown.length > 0);
    console.log('listenWelcome ได้:', shown);
    console.log("ก่อน stop() listener ของ 'welcome' มี:", socket.listeners('welcome').length);
    stop();
    console.log("หลัง stop() เหลือ:", socket.listeners('welcome').length);
    expect(shown).toEqual([welcomeFor(socket.id!)]);
    expect(socket.listeners('welcome')).toEqual([]);
  } finally {
    tiny.close();
  }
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
  const tiny = await tinyServer();
  try {
    const socket = await connectTo(tiny.url, '/lesson08');
    opened.push(socket);
    const result = await Promise.race([sayHello(socket, 'บ๊อบ'), sleep(1000).then(() => 'รอ 1 วินาทีแล้วยังไม่ได้อะไร')]);
    console.log('server จิ๋วได้รับ:', JSON.stringify(tiny.received));
    console.log('sayHello ได้:', result);
    expect(tiny.received, "sayHello ควรส่ง event 'hello' พร้อม { name } หนึ่งครั้ง (ดูชื่อ event และว่าห่อชื่อเป็น { name } แล้ว)").toEqual([{ event: 'hello', args: [{ name: 'บ๊อบ' }] }]);
    expect(result, "sayHello ควรคืนข้อมูลของ 'hello:reply' (ถ้ารอจนหมดเวลา ดูว่าฟังชื่อ 'hello:reply' ตรงทุกตัวอักษร และ resolve ด้วยข้อมูลที่ได้)").toEqual(replyTo({ name: 'บ๊อบ' }));
    expect(socket.listeners('hello:reply').length, "ได้คำตอบแล้วควรเลิกฟัง 'hello:reply' (off ด้วยฟังก์ชันเดิม หรือใช้ once) ไม่อย่างนั้น listener ค้างเพิ่มทุกครั้งที่เรียก").toBe(0);

    const quiet = await Promise.race([
      sayHello(socket, 'ไม่ตอบ').then(() => 'ได้คำตอบ', () => 'reject'),
      sleep(2600).then(() => 'ยังค้าง'),
    ]);
    expect(quiet, 'server เงียบควร reject ภายใน 2 วินาที อย่ารอตลอดไป').toBe('reject');
    expect(socket.listeners('hello:reply').length, 'หมดเวลาแล้วต้องถอดตัวฟังของคำขอนี้ด้วย').toBe(0);
  } finally {
    tiny.close();
  }
});
