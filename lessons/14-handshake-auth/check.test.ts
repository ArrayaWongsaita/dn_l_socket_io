// check ของบท 14 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 14
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson14Module, { findUser, Lesson14Gateway, REJECTED, type Said } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts', 'server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson14Module);
});
afterEach(() => {
  useLesson.getState().socket?.close();
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

type Attempt = { result: 'connect'; socket: Socket } | { result: 'connect_error'; message: string } | { result: 'ค้าง' };

// ลองต่อ /lesson14 พร้อม auth: คืนว่าได้ 'connect', 'connect_error' (พร้อมข้อความ) หรือค้างจนหมดเวลา
function attempt(url: string, auth?: object, timeoutMs = 1500): Promise<Attempt> {
  return new Promise((resolve) => {
    const socket = io(url + '/lesson14', { forceNew: true, transports: ['websocket'], reconnection: false, auth });
    opened.push(socket);
    const timer = setTimeout(() => resolve({ result: 'ค้าง' }), timeoutMs);
    socket.once('connect', () => {
      clearTimeout(timer);
      resolve({ result: 'connect', socket });
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timer);
      resolve({ result: 'connect_error', message: error.message });
    });
  });
}

// server จิ๋วของ check เอง: ยอมเฉพาะ auth.token = 'token-alice' (ข้อ 3 จึงไม่ต้องรอข้อ 1)
// จดไว้ด้วยว่า handshake แต่ละครั้งส่ง token มาทางไหน
async function tinyServer() {
  const http = createServer();
  const ioServer = new Server(http);
  const seen: { auth: unknown; queryToken: unknown }[] = [];
  ioServer.of('/lesson14').use((socket, next) => {
    seen.push({ auth: socket.handshake.auth, queryToken: socket.handshake.query.token });
    if (socket.handshake.auth.token !== 'token-alice') return next(new Error('token ใช้ไม่ได้ (จาก server จิ๋ว)'));
    socket.data.user = { id: 1, name: 'Alice' };
    next();
  });
  ioServer.of('/lesson14').on('connection', (socket) => {
    socket.on('whoami', (ack: (reply: unknown) => void) => ack({ user: socket.data.user }));
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  return { url, seen, ioServer, close: () => ioServer.close() };
}

it('ตัวอย่าง: findUser หาผู้ใช้จาก token ในตาราง', () => {
  console.log("findUser('token-alice') ได้:", findUser('token-alice'));
  console.log("findUser('token-mallory') ได้:", findUser('token-mallory'));
  expect(findUser('token-alice'), 'token-alice ควรเจอ Alice (ดูตาราง tokens)').toEqual({ id: 1, name: 'Alice' });
  expect(findUser('token-mallory'), 'token ที่ไม่อยู่ในตารางควรได้ null').toBeNull();
  expect(findUser(undefined), 'ถ้าไม่มี token ควรได้ null').toBeNull();
});

it('ตัวอย่าง: middleware ที่ไม่เรียก next() ทำให้ client ค้าง (ไม่มีทั้ง connect และ connect_error)', async () => {
  const tiny = await tinyServer();
  let entered = false;
  tiny.ioServer.of('/forgot').use((_socket, _next) => {
    // ลืมเรียก next(): ไม่ผ่าน ไม่ปฏิเสธ
    entered = true;
  });
  try {
    const socket = io(tiny.url + '/forgot', { forceNew: true, transports: ['websocket'], reconnection: false, auth: { token: 'token-alice' } });
    opened.push(socket);
    const events: string[] = [];
    socket.on('connect', () => events.push('connect'));
    socket.on('connect_error', (error) => events.push('connect_error: ' + error.message));
    await vi.waitFor(() => expect(entered, 'check ต้องต่อถึง middleware ของ /forgot ก่อน (ดูชื่อ namespace)').toBe(true), { timeout: 2000 });
    await sleep(1000);
    console.log('ลืม next() แล้วรอ 1000 ms ได้:', { connected: socket.connected, events });
    expect(socket.connected, 'middleware ยังไม่เรียก next() จึงยังต่อติดไม่ได้').toBe(false);
    expect(events, 'เมื่อไม่มีการเรียก next จะยังไม่มีทั้ง connect และ connect_error').toEqual([]);
  } finally {
    await tiny.close();
  }
});

it('ตัวอย่าง: whoAmI ถาม server ว่าเราเป็นใคร (ต่อ server จิ๋วด้วย token-alice)', async () => {
  const tiny = await tinyServer();
  try {
    const socket = await connectTo(tiny.url, '/lesson14', undefined, { token: 'token-alice' });
    opened.push(socket);
    useLesson.setState({ socket });
    const outcome = await useLesson.getState().whoAmI();
    console.log('whoAmI ได้:', 'user' in outcome ? outcome.user : outcome.problem);
    expect(outcome, 'whoAmI ควรอ่านผู้ใช้จาก ack ของ whoami (ดูชื่อ event และฟิลด์ user)').toEqual({ user: { id: 1, name: 'Alice' } });
    expect(useLesson.getState().outcome, 'ตรวจว่า whoAmI เก็บผล ack ใน state ด้วย').toEqual(outcome);
  } finally {
    await tiny.close();
  }
});

exercise(1, 'authenticate ให้ token ที่รู้จักผ่าน และปฏิเสธ token อื่น', async () => {
  const alice = await attempt(server.url, { token: 'token-alice' });
  console.log("ต่อด้วย auth { token: 'token-alice' } ได้:", alice.result === 'connect_error' ? `connect_error: ${alice.message}` : alice.result);
  expect(alice.result, 'ค้าง: ไม่มีทั้ง connect และ connect_error ภายใน 1.5 วินาที (ตอน token ถูก เรียก next() หรือยัง?)').not.toBe('ค้าง');
  expect(alice, 'Alice ใช้ token ที่ถูกต้อง ควรต่อได้ (อ่าน token จาก socket.handshake.auth.token หรือเปล่า? ไม่ใช่ query)').toMatchObject({ result: 'connect' });
  if (alice.result !== 'connect') return;
  useLesson.setState({ socket: alice.socket });
  const outcome = await useLesson.getState().whoAmI();
  const me = 'user' in outcome ? outcome.user : outcome.problem;
  console.log("Alice ถาม 'whoami' ได้:", me);
  expect(me, 'server ควรรู้ว่าเป็น Alice (เก็บผู้ใช้จาก findUser ไว้ที่ socket.data.user หรือยัง?)').toEqual({ id: 1, name: 'Alice' });

  const mallory = await attempt(server.url, { token: 'token-mallory' });
  console.log("ต่อด้วย auth { token: 'token-mallory' } ได้:", mallory.result === 'connect_error' ? `connect_error: ${mallory.message}` : mallory.result);
  expect(mallory.result, 'ค้าง: token ผิดก็ต้องเรียก next พร้อม Error ไม่อย่างนั้น client รอไปเรื่อยๆ').not.toBe('ค้าง');
  expect(mallory.result, 'token ที่ไม่อยู่ในตาราง ไม่ควรต่อได้ (ตรวจผลของ findUser ก่อนเรียก next() หรือยัง?)').toBe('connect_error');
  expect(mallory, 'ข้อความใน connect_error ควรเป็น REJECTED (ส่งด้วย next(new Error(REJECTED)))').toEqual({ result: 'connect_error', message: REJECTED });

  const nobody = await attempt(server.url);
  console.log('ต่อโดยไม่มี auth เลย ได้:', nobody.result === 'connect_error' ? `connect_error: ${nobody.message}` : nobody.result);
  expect(nobody, 'ไม่ส่ง token มาเลยก็ต้องไม่ให้ต่อ ด้วยข้อความ REJECTED').toEqual({ result: 'connect_error', message: REJECTED });
});

exercise(2, 'stamp ใช้ชื่อจาก client.data.user ไม่ใช่ชื่อใน body', () => {
  const gateway = new Lesson14Gateway();
  // socket ปลอมสองตัวที่ middleware (ข้อ 1) เก็บผู้ใช้ไว้แล้ว: ข้อนี้จึงไม่ต้องรอข้อ 1
  const asBob = { id: 'socket-of-bob', data: { user: { id: 2, name: 'Bob' } } } as never;
  const asCarol = { id: 'socket-of-carol', data: { user: { id: 3, name: 'Carol' } } } as never;

  const honest = gateway.stamp(asBob, { text: 'สวัสดี' });
  console.log("Bob ส่ง { text: 'สวัสดี' } ได้:", honest);
  expect(honest, "ควรได้ { from: 'Bob', text: 'สวัสดี' } (from คือชื่อผู้ใช้ ไม่ใช่ socket id; ถ้าได้ null ดูว่าอ่าน text ด้วย toText หรือยัง)").toEqual({ from: 'Bob', text: 'สวัสดี' });

  const spoof: Said | null = gateway.stamp(asBob, { text: 'โอนเงินให้ Bob ด้วย', from: 'Alice' });
  console.log("Bob แอบส่ง { text, from: 'Alice' } ได้:", spoof);
  expect(spoof?.from, "Bob ใส่ from: 'Alice' มาใน body แต่ server ควรประทับว่า 'Bob' (ชื่อต้องมาจาก client.data.user ไม่ใช่ body.from)").toBe('Bob');

  expect(gateway.stamp(asCarol, { text: 'ฮัลโหล' }), "socket ของ Carol ควรได้ from: 'Carol' (อย่าเขียนชื่อตายตัว)").toEqual({ from: 'Carol', text: 'ฮัลโหล' });
  expect(gateway.stamp(asBob, { text: '   ' }), 'text ว่างควรได้ null (ไม่ส่งข้อความว่างต่อ)').toBeNull();
});

exercise(3, 'start ต่อพร้อม auth.token และแสดงผลการต่อจาก server', async () => {
  const tiny = await tinyServer();
  try {
    const stop = useLesson.getState().start(tiny.url, 'token-alice');
    try {
      const socket = useLesson.getState().socket;
      expect(socket?.active, 'start ควรสร้าง socket ที่ยังไม่เริ่มต่อ (ตั้ง autoConnect ให้รอหน้าเว็บเรียก connect)').toBe(false);
      useLesson.getState().connect();
      await vi.waitFor(() => {
        expect(tiny.seen[0], 'server ควรเห็น handshake (ต่อเข้า namespace /lesson14 หรือยัง?)').toBeDefined();
      }, { timeout: 2000 });
      console.log('server จิ๋วเห็น handshake:', JSON.stringify(tiny.seen[0]));
      expect(tiny.seen[0]?.queryToken, 'ให้ใส่ token ใน auth ของ io() (ตอนนี้ server เห็น token ใน query string)').toBeUndefined();
      expect(tiny.seen[0]?.auth, 'server ควรได้ token ใน handshake.auth (ส่ง token ผ่านตัวเลือก auth ของ io() หรือยัง?)').toEqual({ token: 'token-alice' });
      await vi.waitFor(() => {
        expect(useLesson.getState().outcome, 'token ถูกควรต่อได้และ whoami ควรตอบว่าเป็น Alice (ดูผล connect และ auth)').toEqual({ user: { id: 1, name: 'Alice' } });
      }, { timeout: 3000 });
      console.log("start ด้วย 'token-alice' ได้:", useLesson.getState().outcome);
      expect(socket?.connected, 'เมื่อ token ถูกต้อง socket ควรต่อติด').toBe(true);
    } finally {
      stop();
    }

    const stopRejected = useLesson.getState().start(tiny.url, 'token-mallory');
    try {
      const socket = useLesson.getState().socket;
      useLesson.getState().connect();
      await vi.waitFor(() => {
        expect(useLesson.getState().outcome, 'token ผิดควรได้ข้อความที่ server ส่งมาใน connect_error').toEqual({ problem: 'token ใช้ไม่ได้ (จาก server จิ๋ว)' });
      }, { timeout: 2000 });
      console.log("start ด้วย 'token-mallory' ได้:", useLesson.getState().outcome);
      expect(socket?.connected, 'token ผิดไม่ควรต่อติด (ดู auth ที่ส่งไป)').toBe(false);
      expect(socket?.active, 'ปิด socket ที่ถูกปฏิเสธใน connect_error เพื่อหยุดการต่อ').toBe(false);
    } finally {
      stopRejected();
    }
  } finally {
    await tiny.close();
  }
});
