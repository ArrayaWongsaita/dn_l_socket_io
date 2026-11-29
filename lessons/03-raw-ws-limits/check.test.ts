// check ของบท 03 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 03
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { connectChat, type Status } from './client.ts';
import Lesson03Module, { broadcast, ChatServer, parseMessage, type ChatOut } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let chat: ChatServer;

beforeAll(async () => {
  process.env.LESSON03_WS_PORT = '0'; // ws ของบทนี้เปิดบนพอร์ตว่าง ไม่ชนกับ pnpm dev
  server = await startLesson(Lesson03Module);
  chat = server.app.get(ChatServer);
});
afterAll(() => server.close());

// ผู้ใช้จำลอง: ต่อ ws ตรงๆ แล้วเก็บทุกข้อความที่ได้รับ (ทั้งแบบ string ดิบ และแบบแปลงเป็น object แล้ว)
type User = { ws: WebSocket; raw: string[]; inbox: ChatOut[] };
const users: User[] = [];
afterEach(() => {
  for (const user of users.splice(0)) user.ws.terminate();
});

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
async function waitUntil(done: () => boolean, what: string, timeoutMs = 1000) {
  for (let waited = 0; !done(); waited += 10) {
    if (waited >= timeoutMs) throw new Error(`รอ${what} นานเกิน ${timeoutMs} ms แต่ไม่มีมา`);
    await sleep(10);
  }
}

const has = (user: User, message: ChatOut) => user.inbox.some((m) => JSON.stringify(m) === JSON.stringify(message));

it('ตัวอย่าง: sendJson ส่ง object เป็น JSON (string) ในสาย', async () => {
  const user = await join();
  console.log('sendJson ได้:', user.raw[0]);
  expect(typeof user.raw[0]).toBe('string');
  expect(JSON.parse(user.raw[0]!)).toMatchObject({ type: 'system' });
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
  const [a, b] = [await join(), await join()];
  a.ws.send(JSON.stringify({ type: 'nick', name: 'ต้น' }));
  await waitUntil(() => has(a, { type: 'system', text: 'ตอนนี้คุณชื่อ ต้น' }), ' { type: "system", text: "ตอนนี้คุณชื่อ ต้น" } ที่คนตั้งชื่อ');

  a.ws.send(JSON.stringify({ type: 'chat', text: 'สวัสดี' }));
  const hello: ChatOut = { type: 'chat', from: 'ต้น', text: 'สวัสดี' };
  await waitUntil(() => has(a, hello) && has(b, hello), ` ${JSON.stringify(hello)} ให้ครบทั้ง 2 คน (สะกด type 'chat' ถูกไหม? from ควรเป็นชื่อที่ตั้งไว้)`);
  expect(b.inbox.some((m) => m.type === 'system' && m.text.includes('ต้น')), "ข้อความ 'ตอนนี้คุณชื่อ ...' ควรส่งหาคนตั้งชื่อคนเดียว (ใช้ sendJson ไม่ใช่ broadcast)").toBe(false);

  a.ws.send('สวัสดี (ไม่ใช่ JSON)');
  a.ws.send(JSON.stringify({ type: 'dance' }));
  a.ws.send(JSON.stringify({ type: 'nick' }));
  a.ws.send(JSON.stringify({ type: 'chat', text: 42 }));
  await waitUntil(() => a.inbox.filter((m) => m.type === 'error').length === 4, ' error กลับมาสี่ครั้ง สำหรับ JSON ผิด, type อื่น, nick ที่ไม่มี name และ chat ที่ text ไม่ใช่ string');
  expect(b.inbox.some((m) => m.type === 'error'), 'error ควรส่งหาคนส่งคนเดียว').toBe(false);
});

it('ไม่มี reconnect: server กลับมาแล้ว แต่ client ยังหลุดอยู่', async () => {
  const statuses: Status[] = [];
  const port = chat.port;
  const conn = connectChat(`ws://127.0.0.1:${port}`, () => {}, (s) => statuses.push(s));
  await waitUntil(() => statuses.includes('open'), 'ให้ต่อติด');

  await chat.stop(); // server ล่ม
  await waitUntil(() => statuses.includes('closed'), 'ให้ client รู้ว่าหลุด');
  expect(await chat.start(port), 'server ควรเปิดกลับมาที่พอร์ตเดิม').toBe(port); // server กลับมา
  await sleep(500);

  console.log('สถานะของ client ตามลำดับ:', statuses.join(' -> '));
  expect(statuses, 'WebSocket ดิบไม่ต่อใหม่เอง จึงควรจบที่ closed').toEqual(['connecting', 'open', 'closed']);
  conn.close();
});
