// check ของบท 09 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 09
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server, type Socket as ServerSocket } from 'socket.io';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson09Module, { SLOW_MS, type AddReply } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
const initialState = useLesson.getState();
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
const closers: (() => Promise<void>)[] = [];
const timers: ReturnType<typeof setTimeout>[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson09Module);
});
afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  opened.splice(0).forEach((socket) => socket.close());
  timers.splice(0).forEach((timer) => clearTimeout(timer));
  await Promise.all(closers.splice(0).map((close) => close()));
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

// จำกัดเวลารอใน check เพื่อให้ข้อผิดพลาดไปถึง expect ที่มีคำใบ้
async function settle<T>(promise: Promise<T>, ms = 5000): Promise<T | string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const none = new Promise<string>((resolve) => {
    timer = setTimeout(() => resolve(`(ไม่มีคำตอบภายใน ${ms} ms)`), ms);
  });
  const caught = promise.then(
    (value) => value,
    (error: Error) => `(reject: ${error.message})`,
  );
  try {
    return await Promise.race([caught, none]);
  } finally {
    clearTimeout(timer);
  }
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
  useLesson.getState().start(server.url);
  const socket = useLesson.getState().socket!;
  const connected = waitFor(socket, 'connect', 3000);
  useLesson.getState().connect();
  await connected;

  const reply = await settle(useLesson.getState().squareWithCallback(7));
  console.log('math:square 7 แล้ว callback ได้:', reply);
  expect(reply, 'ส่ง 7 ควรได้ { result: 49 } (ดู event math:square และ callback ตัวท้ายของ emit)').toEqual({ result: 49 });
  expect(useLesson.getState().answer, 'คำตอบล่าสุดควรได้ค่าจาก callback ของ math:square').toBe('math:square: {"result":49}');

  const wrong = await settle(useLesson.getState().squareWithCallback('เจ็ด'));
  console.log("math:square 'เจ็ด' แล้ว callback ได้:", wrong);
  expect(wrong, 'ส่งข้อความควรได้ { error } กลับมาเป็น ack (ดูการตรวจชนิดข้อมูลใน gateway)').toEqual({
    error: expect.stringMatching(/[ก-๙]/),
  });
});

it('ackTimeout: ตั้งเวลารอให้ทุก emit ของ socket ถ้า server ตอบไม่ทันก็ reject', async () => {
  const socket = io(server.url + '/lesson09', {
    ackTimeout: 300, // ทุก emit ที่ขอ ack บน socket นี้รอได้ไม่เกิน 300 ms
    forceNew: true, transports: ['websocket'], reconnection: false,
  });
  opened.push(socket);
  await waitFor(socket, 'connect', 3000);
  const result = await settle(socket.emitWithAck('math:slow', { a: 1, b: 2 }));
  console.log(`ackTimeout 300 ms, math:slow ตอบหลัง ${SLOW_MS} ms ได้:`, result);
  // รอให้ handler ที่ยังทำงานอยู่ตอบเสร็จก่อนปิด socket ของ check
  await sleep(SLOW_MS);
  expect(result, 'math:slow ควรหมดเวลารอ ack (ดู ackTimeout ตอนสร้าง socket)').toBe('(reject: operation has timed out)');
});

exercise(1, "gateway รับ 'math:add' แล้ว return { sum } หรือ { error } เป็น ack", async () => {
  const socket = await connectTo(server.url, '/lesson09');
  opened.push(socket);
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
  // ตอบครั้งแรกทันที จากนั้นรอให้ครบสามคำถามแล้วตอบย้อนลำดับ
  const received: unknown[][] = [];
  const answered: number[] = [];
  const pending: (() => void)[] = [];
  const url = await tinyServer((socket) => {
    socket.on('math:add', (...args: unknown[]) => {
      const ack = args.pop() as (reply: unknown) => void;
      received.push(args);
      const { a, b } = (args[0] ?? {}) as { a: number; b: number };
      const reply = () => {
        answered.push(a + b);
        if (typeof ack === 'function') ack({ sum: a + b });
      };
      if (received.length === 1) {
        reply();
        return;
      }
      pending.push(reply);
      if (pending.length === 3) pending.splice(0).reverse().forEach((send) => send());
    });
  });
  useLesson.setState({ socket: await connectTo(url, '/lesson09') });

  const one = await settle(useLesson.getState().add(2, 3));
  console.log('add(2, 3) ได้:', one, '  server ได้รับ:', JSON.stringify(received[0]));
  expect(received.length, "add ควรส่ง event 'math:add' ไป 1 ครั้ง (ถ้า server ไม่ได้อะไรเลย ดูชื่อ event ว่าสะกดตรงทุกตัวอักษรไหม)").toBe(1);
  expect(received[0], 'ข้อมูลที่ส่งไปควรเป็น object { a, b } ตัวเดียว (ส่ง a, b แยกกันเป็นสองตัว gateway อ่านไม่ได้)').toEqual([{ a: 2, b: 3 }]);
  expect(one, "add ควรคืนสิ่งที่ server ตอบ { sum: 5 } (ถ้าได้ '(ไม่มีคำตอบ...)' แปลว่าไม่ได้รอ ack: ใช้ emitWithAck แล้วคืน Promise ของมัน)").toEqual({ sum: 5 });
  expect(useLesson.getState().answer, 'คำตอบล่าสุดควรแสดง ack ที่ add ได้จาก server').toBe('math:add: {"sum":5}');

  answered.length = 0;
  const { add } = useLesson.getState();
  const all = await settle(Promise.all([add(1, 2), add(10, 20), add(100, 200)]));
  console.log('ถาม 1+2, 10+20, 100+200 พร้อมกัน server ตอบตามลำดับนี้:', answered);
  console.log('แต่ add แต่ละตัวได้:', all);
  expect(all, 'ถามพร้อมกัน 3 ข้อ แต่ละ add ต้องได้คำตอบของข้อตัวเอง แม้ server ตอบสลับลำดับ').toEqual([{ sum: 3 }, { sum: 30 }, { sum: 300 }]);
  expect(answered, 'server จิ๋วควรตอบย้อนลำดับเพื่อทดสอบว่าแต่ละคำถามได้ ack ของตัวเอง').toEqual([300, 30, 3]);
});

exercise(3, "askWithTimeout รอ ack ไม่เกินเวลาที่กำหนด ไม่ทันก็คืน 'timeout'", async () => {
  // server จิ๋ว: math:add ตอบทันที, math:slow ตอบหลัง 600 ms, math:never ไม่ตอบเลย
  const url = await tinyServer((socket) => {
    socket.on('math:add', (body: { a: number; b: number }, ack: (reply: unknown) => void) => ack({ sum: body.a + body.b }));
    socket.on('math:slow', (body: { a: number; b: number }, ack: (reply: unknown) => void) => {
      timers.push(setTimeout(() => ack({ sum: body.a + body.b }), 600));
    });
    socket.on('math:never', () => {});
  });
  useLesson.setState({ socket: await connectTo(url, '/lesson09') });
  const { askWithTimeout } = useLesson.getState();

  const fast = await settle(askWithTimeout<AddReply>('math:add', { a: 1, b: 2 }, 1000));
  expect(fast, 'ถ้า server ตอบทัน ควรคืนคำตอบนั้น { sum: 3 } (ส่ง event และ data ที่ได้รับมาไปตรงๆ)').toEqual({ sum: 3 });

  const never = await settle(askWithTimeout<AddReply>('math:never', {}, 300));
  console.log('math:never รอ 300 ms ได้:', never);
  expect(never, "server ไม่ตอบ ควรได้ 'timeout' (ถ้าได้ '(ไม่มีคำตอบ...)' แปลว่ายังไม่ได้ตั้ง socket.timeout ถ้าได้ '(reject: ...)' แปลว่ายังไม่ได้ catch)").toBe('timeout');

  const late = await settle(askWithTimeout<AddReply>('math:slow', { a: 1, b: 2 }, 200));
  expect(late, "รอ 200 ms แต่ server ตอบหลัง 600 ms ควรได้ 'timeout'").toBe('timeout');
  expect(useLesson.getState().answer, 'คำตอบล่าสุดควรบอกว่า math:slow หมดเวลารอ 200 ms').toBe('math:slow: timeout (รอ 200 ms แล้วไม่มีคำตอบ)');

  const patient = await settle(askWithTimeout<AddReply>('math:slow', { a: 1, b: 2 }, 3000));
  console.log('math:slow (ตอบหลัง 600 ms) รอ 200 ms ได้:', late, '  รอ 3000 ms ได้:', patient);
  expect(patient, 'รอ 3000 ms ควรทันคำตอบ { sum: 3 } (ถ้าได้ timeout แปลว่าไม่ได้ใช้ timeoutMs ที่ส่งมา)').toEqual({ sum: 3 });
});
