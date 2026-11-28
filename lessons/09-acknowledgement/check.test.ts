// check ของบท 09 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 09
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server, type Socket as ServerSocket } from 'socket.io';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { add, askWithTimeout, squareWithCallback } from './client.ts';
import Lesson09Module, { SLOW_MS, type SquareReply } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
const closers: (() => void)[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson09Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
  closers.splice(0).forEach((close) => close());
});
afterAll(() => server.close());

async function lessonSocket(url = server.url): Promise<Socket> {
  const socket = await connectTo(url, '/lesson09');
  opened.push(socket);
  return socket;
}

// รอคำตอบไม่เกิน ms: ไม่มาก็ได้ข้อความบอกว่าไม่มีคำตอบ (check จึงไม่ค้าง) และ reject ก็ได้ข้อความบอกว่า reject
function settle<T>(promise: Promise<T>, ms = 2000): Promise<T | string> {
  const none = sleep(ms).then(() => `(ไม่มีคำตอบภายใน ${ms} ms)`);
  const caught = promise.then(
    (value) => value,
    (error: Error) => `(reject: ${error.message})`,
  );
  return Promise.race([caught, none]);
}

// server จิ๋วของ check เอง (namespace /lesson09): setup บอกว่าแต่ละ event ตอบอย่างไร จึงไม่ต้องรอข้อ 1
async function tinyServer(setup: (socket: ServerSocket) => void): Promise<string> {
  const http = createServer();
  const ioServer = new Server(http);
  ioServer.of('/lesson09').on('connection', setup);
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  closers.push(() => ioServer.close());
  return `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
}

it('ตัวอย่าง: squareWithCallback ถาม math:square แล้ว callback ได้คำตอบของคำถามนั้น', async () => {
  const socket = await lessonSocket();
  const reply = await new Promise<SquareReply>((resolve) => squareWithCallback(socket, 7, resolve));
  console.log('math:square 7 แล้ว callback ได้:', reply);
  const wrong = await new Promise<SquareReply>((resolve) => squareWithCallback(socket, 'เจ็ด' as unknown as number, resolve));
  console.log("math:square 'เจ็ด' แล้ว callback ได้:", wrong);
  expect(reply).toEqual({ result: 49 });
});

it('ackTimeout: ตั้งเวลารอให้ทุก emit ของ socket ถ้า server ตอบไม่ทันก็ reject', async () => {
  const socket = io(server.url + '/lesson09', {
    ackTimeout: 300, // ทุก emit ของ socket นี้รอ ack ได้ไม่เกิน 300 ms
    forceNew: true, transports: ['websocket'], reconnection: false,
  });
  opened.push(socket);
  await waitFor(socket, 'connect');
  const result = await socket.emitWithAck('math:slow', { a: 1, b: 2 }).then(
    (reply: unknown) => reply,
    (error: Error) => `reject: ${error.message}`,
  );
  console.log(`ackTimeout 300 ms, math:slow ตอบหลัง ${SLOW_MS} ms ได้:`, result);
  expect(result).toBe('reject: operation has timed out');
});

exercise(1, "gateway รับ 'math:add' แล้ว return { sum } หรือ { error } เป็น ack", async () => {
  const socket = await lessonSocket();
  const ask = (...args: unknown[]) => settle(socket.timeout(1000).emitWithAck('math:add', ...args), 2000);

  const reply = await ask({ a: 2, b: 3 });
  console.log('math:add { a: 2, b: 3 } ได้:', reply);
  expect(reply, "ส่ง { a: 2, b: 3 } ควรได้ ack { sum: 5 } (ถ้าได้ reject: operation has timed out แปลว่าไม่มีใครตอบ: ติด @SubscribeMessage('math:add') สะกดตรงไหม และ method return ค่าหรือยัง)").toEqual({ sum: 5 });
  expect(await ask({ a: -1.5, b: 4 }), 'ทศนิยมและเลขติดลบก็ต้องบวกได้: { a: -1.5, b: 4 } ควรได้ { sum: 2.5 }').toEqual({ sum: 2.5 });

  const bad: unknown[][] = [[{ a: '2', b: 3 }], [{ a: 1 }], ['สองบวกสาม'], []];
  const replies = [];
  for (const args of bad) replies.push(await ask(...args));
  console.log('ส่ง body เสีย 4 แบบ ได้:', replies);
  for (const [i, wrong] of replies.entries()) {
    expect(wrong, `body เสีย ${JSON.stringify(bad[i][0]) ?? '(ไม่มี body)'} ควรได้ { error: 'ข้อความ' } ไม่ใช่ sum (ถ้าได้ '23' แปลว่าไม่ได้ตรวจว่าเป็น number ก่อนบวก ถ้าไม่มีคำตอบ แปลว่า handler พังหรือ return undefined)`).toEqual({
      error: expect.stringMatching(/\S/),
    });
  }
  expect(socket.connected, 'socket ควรยังต่ออยู่หลังส่ง body เสีย').toBe(true);
});

exercise(2, "add ถาม 'math:add' ด้วย emitWithAck แล้วคืนคำตอบของคำถามนั้น", async () => {
  // server จิ๋ว: ตอบ math:add ช้าเร็วไม่เท่ากัน (ตัวเลขใหญ่ตอบก่อน) และจดว่าได้รับอะไร
  const received: unknown[][] = [];
  const answered: number[] = [];
  const url = await tinyServer((socket) => {
    socket.on('math:add', async (...args: unknown[]) => {
      const ack = args.pop() as (reply: unknown) => void;
      received.push(args);
      const { a, b } = (args[0] ?? {}) as { a: number; b: number };
      await sleep(Math.max(0, 300 - a));
      answered.push(a + b);
      ack({ sum: a + b });
    });
  });
  const socket = await lessonSocket(url);

  const one = await settle(add(socket, 2, 3));
  console.log('add(socket, 2, 3) ได้:', one, '  server ได้รับ:', JSON.stringify(received[0]));
  expect(received.length, "add ควรส่ง event 'math:add' ไป 1 ครั้ง (ถ้า server ไม่ได้อะไรเลย ดูชื่อ event ว่าสะกดตรงทุกตัวอักษรไหม)").toBe(1);
  expect(received[0], 'ข้อมูลที่ส่งไปควรเป็น object { a, b } ตัวเดียว (ส่ง a, b แยกกันเป็นสองตัว gateway อ่านไม่ได้)').toEqual([{ a: 2, b: 3 }]);
  expect(one, "add ควรคืนสิ่งที่ server ตอบ { sum: 5 } (ถ้าได้ '(ไม่มีคำตอบ...)' แปลว่าไม่ได้รอ ack: ใช้ emitWithAck แล้วคืน Promise ของมัน)").toEqual({ sum: 5 });

  answered.length = 0;
  const all = await settle(Promise.all([add(socket, 1, 2), add(socket, 10, 20), add(socket, 100, 200)]));
  console.log('ถาม 1+2, 10+20, 100+200 พร้อมกัน server ตอบตามลำดับนี้:', answered);
  console.log('แต่ add แต่ละตัวได้:', all);
  expect(all, 'ถามพร้อมกัน 3 ข้อ แต่ละ add ต้องได้คำตอบของข้อตัวเอง แม้ server ตอบสลับลำดับ').toEqual([{ sum: 3 }, { sum: 30 }, { sum: 300 }]);
});

exercise(3, "askWithTimeout รอ ack ไม่เกินเวลาที่กำหนด ไม่ทันก็คืน 'timeout'", async () => {
  // server จิ๋ว: math:add ตอบทันที, math:slow ตอบหลัง 600 ms, math:never ไม่ตอบเลย
  const url = await tinyServer((socket) => {
    socket.on('math:add', (body: { a: number; b: number }, ack: (reply: unknown) => void) => ack({ sum: body.a + body.b }));
    socket.on('math:slow', async (body: { a: number; b: number }, ack: (reply: unknown) => void) => {
      await sleep(600);
      ack({ sum: body.a + body.b });
    });
    socket.on('math:never', () => {});
  });
  const socket = await lessonSocket(url);

  const fast = await settle(askWithTimeout(socket, 'math:add', { a: 1, b: 2 }, 1000));
  expect(fast, 'ถ้า server ตอบทัน ควรคืนคำตอบนั้น { sum: 3 } (ส่ง event และ data ที่ได้รับมาไปตรงๆ)').toEqual({ sum: 3 });

  const never = await settle(askWithTimeout(socket, 'math:never', {}, 300));
  console.log('math:never รอ 300 ms ได้:', never);
  expect(never, "server ไม่ตอบ ควรได้ 'timeout' (ถ้าได้ '(ไม่มีคำตอบ...)' แปลว่ายังไม่ได้ตั้ง socket.timeout ถ้าได้ '(reject: ...)' แปลว่ายังไม่ได้ catch)").toBe('timeout');

  const late = await settle(askWithTimeout(socket, 'math:slow', { a: 1, b: 2 }, 200));
  const patient = await settle(askWithTimeout(socket, 'math:slow', { a: 1, b: 2 }, 3000));
  console.log('math:slow (ตอบหลัง 600 ms) รอ 200 ms ได้:', late, '  รอ 3000 ms ได้:', patient);
  expect(late, "รอ 200 ms แต่ server ตอบหลัง 600 ms ควรได้ 'timeout'").toBe('timeout');
  expect(patient, 'รอ 3000 ms ควรทันคำตอบ { sum: 3 } (ถ้าได้ timeout แปลว่าไม่ได้ใช้ timeoutMs ที่ส่งมา)').toEqual({ sum: 3 });
});
