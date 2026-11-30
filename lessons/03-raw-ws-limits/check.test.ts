// check ของบท 03 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 03
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson, type Status } from './client.ts';
import Lesson03Module, { broadcast, ChatServer, parseMessage, type ChatOut } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let chat: ChatServer;
const initialState = useLesson.getState();

beforeAll(async () => {
  process.env.LESSON03_WS_PORT = '0'; // ws ของบทนี้เปิดบนพอร์ตว่าง ไม่ชนกับ pnpm dev
  server = await startLesson(Lesson03Module);
  chat = server.app.get(ChatServer);
});
afterAll(() => server.close());
afterEach(() => {
  for (const user of users.splice(0)) user.ws.terminate();
  useLesson.getState().close(); // ปิดสายของ store ก่อนคืนค่าเริ่มต้น
  useLesson.setState(initialState, true); // แต่ละ test จะได้ไม่ปนกัน
});

// ผู้ใช้จำลอง: ต่อ ws ตรงๆ แล้วเก็บทุกข้อความที่ได้รับ (ทั้งแบบ string ดิบ และแบบแปลงเป็น object แล้ว)
type User = { ws: WebSocket; raw: string[]; inbox: ChatOut[] };
const users: User[] = [];

async function join(): Promise<User> {
  const ws = new WebSocket(`ws://127.0.0.1:${chat.port}`);
  const user: User = { ws, raw: [], inbox: [] };
  ws.on('message', (data) => {
    user.raw.push(data.toString());
    try {
      user.inbox.push(JSON.parse(data.toString()));
    } catch {
      // ข้อความที่ไม่ใช่ JSON เก็บไว้ใน raw อย่างเดียว
    }
  });
  users.push(user);
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });
  await waitUntil(() => user.raw.length > 0, 'ข้อความทักทายตอนต่อเข้ามา');
  return user;
}

// รอจนเงื่อนไขเป็นจริง; ถ้าไม่เป็นภายในเวลาที่กำหนด จะ fail พร้อมบอกว่ารออะไรอยู่
async function waitUntil(done: () => boolean, what: string, timeoutMs = 2000) {
  for (let waited = 0; !done(); waited += 10) {
    if (waited >= timeoutMs) throw new Error(`รอ${what} นานเกิน ${timeoutMs} ms แต่ไม่มีมา`);
    await sleep(10);
  }
}

const has = (user: User, message: ChatOut) => user.inbox.some((m) => JSON.stringify(m) === JSON.stringify(message));
const url = () => `ws://127.0.0.1:${chat.port}`;

it('ตัวอย่าง: store ต่อ server และเก็บข้อความที่ JSON.parse แล้วไว้ใน messages', async () => {
  useLesson.getState().connect(url());
  await waitUntil(() => useLesson.getState().status === 'open', 'ให้ store ต่อติด');
  await waitUntil(() => useLesson.getState().messages.length > 0, 'ข้อความทักทายจาก server');

  const welcome = useLesson.getState().messages[0]!;
  useLesson.getState().send({ type: 'nick', name: 'ต้น' });
  console.log('สถานะ:', useLesson.getState().status);
  console.log('ทางสาย (รับ):', JSON.stringify(welcome));
  console.log('ทางสาย (ส่ง):', JSON.stringify({ type: 'nick', name: 'ต้น' }));
  expect(useLesson.getState().status, 'หลังต่อติด status ควรเป็น open (ตั้งค่าใน onopen แล้วหรือยัง?)').toBe('open');
  expect(welcome, 'ข้อความแรกควรเป็น system ที่ server ส่งมาตอนต่อเข้า').toMatchObject({ type: 'system' });
  expect(typeof welcome, 'messages ควรเก็บ object ที่ JSON.parse แล้ว ไม่ใช่ string ดิบ').toBe('object');
});

exercise(1, 'parseMessage แปลง JSON เป็น object และคืน null เมื่ออ่านไม่ออก', () => {
  expect(parseMessage('{"type":"chat","text":"สวัสดี"}'), 'JSON ที่มี type ควรได้ object เดิมกลับมา').toEqual({ type: 'chat', text: 'สวัสดี' });
  expect(() => parseMessage('สวัสดี'), 'ข้อความที่ไม่ใช่ JSON ห้ามทำให้ throw (JSON.parse throw เมื่ออ่านไม่ออก: ห่อด้วย try/catch หรือยัง?)').not.toThrow();
  expect(parseMessage('สวัสดี'), 'ข้อความที่ไม่ใช่ JSON ควรได้ null').toBeNull();
  expect(parseMessage('{"text":"ไม่มี type"}'), 'JSON ที่ไม่มีช่อง type ควรได้ null (ดู typeof ของ type หรือยัง?)').toBeNull();
  expect(parseMessage('null'), 'JSON ที่เป็น null ควรได้ null และห้าม throw').toBeNull();
  expect(parseMessage('{"type":"dance"}'), 'ข้อ 1 อ่านซอง: type เป็น string ก็คืน object ได้ เรื่องชนิดที่ใช้ได้ตรวจทีหลัง').toEqual({ type: 'dance' });
});

exercise(2, 'broadcast ส่งหาทุกคนที่ยังต่ออยู่', async () => {
  const [a, b, c] = [await join(), await join(), await join()];
  let sentToClosed = 0;
  const closed = { readyState: WebSocket.CLOSED, send: () => sentToClosed++ } as unknown as WebSocket;
  const message: ChatOut = { type: 'chat', from: 'check', text: 'ถึงทุกคน' };
  broadcast([...chat.wss!.clients, closed], message);
  await waitUntil(() => [a, b, c].every((u) => has(u, message)), 'ให้ทั้ง 3 คนได้ข้อความ');
  for (const user of [a, b, c]) {
    expect(user.inbox.filter((m) => m.type === 'chat').length, 'แต่ละคนควรได้ข้อความ 1 ครั้งพอดี').toBe(1);
  }
  expect(sentToClosed, 'ไม่ควรส่งหา socket ที่ readyState ไม่ใช่ WebSocket.OPEN (เช็ค readyState ก่อนส่งหรือยัง?)').toBe(0);
});

exercise(3, 'handleMessage แยกทางตาม type: nick, chat และข้อความที่อ่านไม่ออก', async () => {
  const b = await join();
  const { connect, send } = useLesson.getState();
  connect(url());
  await waitUntil(() => useLesson.getState().status === 'open', 'ให้ store ต่อติด');
  const messages = () => useLesson.getState().messages;

  send({ type: 'nick', name: 'ต้น' });
  await waitUntil(
    () => messages().some((m) => m.type === 'system' && m.text === 'ตอนนี้คุณชื่อ ต้น'),
    ' { type: "system", text: "ตอนนี้คุณชื่อ ต้น" } ใน messages ของ store',
  );

  send({ type: 'chat', text: 'สวัสดี' });
  const hello: ChatOut = { type: 'chat', from: 'ต้น', text: 'สวัสดี' };
  await waitUntil(
    () => messages().some((m) => JSON.stringify(m) === JSON.stringify(hello)) && has(b, hello),
    ` ${JSON.stringify(hello)} ให้ทั้ง store และอีกคน (สะกด type 'chat' ถูกไหม? from ควรเป็นชื่อที่ตั้งไว้)`,
  );
  expect(b.inbox.some((m) => m.type === 'system' && m.text.includes('ต้น')), "ข้อความ 'ตอนนี้คุณชื่อ ...' ควรส่งหาคนตั้งชื่อคนเดียว (ใช้ sendJson ไม่ใช่ broadcast)").toBe(false);

  // เฟรมที่ store สร้างเองไม่ได้ (ไม่ใช่ JSON / type แปลก) ส่งผ่าน socket ใน store ตรง ๆ
  const socket = useLesson.getState().socket!;
  socket.send('สวัสดี (ไม่ใช่ JSON)');
  socket.send(JSON.stringify({ type: 'dance' }));
  socket.send(JSON.stringify({ type: 'nick' }));
  socket.send(JSON.stringify({ type: 'chat', text: 42 }));
  await waitUntil(
    () => messages().filter((m) => m.type === 'error').length === 4,
    ' error กลับมาสี่ครั้ง สำหรับ JSON ผิด, type อื่น, nick ที่ไม่มี name และ chat ที่ text ไม่ใช่ string',
  );
  expect(b.inbox.some((m) => m.type === 'error'), 'error ควรส่งหาคนส่งคนเดียว').toBe(false);
});

it('ไม่มี reconnect: server กลับมาแล้ว แต่ store ยังหลุดอยู่', async () => {
  const statuses: Status[] = [useLesson.getState().status];
  const unsubscribe = useLesson.subscribe((state) => {
    if (state.status !== statuses[statuses.length - 1]) statuses.push(state.status);
  });
  const port = chat.port;
  useLesson.getState().connect(`ws://127.0.0.1:${port}`);
  await waitUntil(() => useLesson.getState().status === 'open', 'ให้ store ต่อติด');

  await chat.stop(); // server ล่ม
  await waitUntil(() => useLesson.getState().status === 'closed', 'ให้ store รู้ว่าหลุด');
  expect(await chat.start(port), 'server ควรเปิดกลับมาที่พอร์ตเดิม').toBe(port); // server กลับมา
  await sleep(500);
  unsubscribe();

  console.log('สถานะของ store ตามลำดับ:', statuses.join(' -> '));
  expect(statuses, 'WebSocket ดิบไม่ต่อใหม่เอง store จึงควรจบที่ closed (ถ้าเห็น connecting/open อีก แปลว่ามีโค้ดต่อใหม่)').toEqual(['connecting', 'open', 'closed']);
});
