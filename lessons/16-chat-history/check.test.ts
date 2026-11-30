// check ของบท 16 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 16
// ต้องมี PostgreSQL ที่ติดตั้งในเครื่อง และรัน pnpm db:migrate กับ pnpm db:seed แล้ว (DATABASE_URL อยู่ใน .env)
// check เก็บข้อความของตัวเองแล้วลบทิ้งเมื่อจบ ข้อความที่คุณพิมพ์ในหน้าเว็บไม่ถูกแตะ
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';
import { collect, connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { joinRoom } from '../15-chat-rooms/client.ts';
import { HISTORY_LIMIT, useLesson } from './client.ts';
import Lesson16Module, { ChatGateway, type SavedMessage, type SendReply } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
// ทุกข้อความที่ check นี้เก็บขึ้นต้นด้วยป้ายนี้ จึงลบเฉพาะของตัวเองได้
const MARK = '[check16]';
let server: Awaited<ReturnType<typeof startLesson>>;
let prisma: PrismaService;
const opened: Socket[] = [];
const initialState = useLesson.getState();
let stop: (() => void) | undefined;

beforeAll(async () => {
  server = await startLesson(Lesson16Module);
  prisma = server.app.get(PrismaService);
});
afterEach(() => {
  stop?.();
  stop = undefined;
  const { socket } = useLesson.getState();
  if (socket && !opened.includes(socket)) socket.close();
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.setState(initialState, true);
});
afterAll(async () => {
  await prisma?.message.deleteMany({ where: { text: { startsWith: MARK } } });
  await server?.close();
  await prisma?.$disconnect();
});

// ต่อ /lesson16 เป็นผู้ใช้คนหนึ่ง (token แบบบท 14)
async function as(name: string) {
  const socket = await connectTo(server.url, '/lesson16', undefined, { token: 'token-' + name.toLowerCase() });
  opened.push(socket);
  return socket;
}

// ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา
async function until(condition: () => boolean, timeoutMs = 3000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

const short = (messages: SavedMessage[]) => messages.map((m) => `${m.from}: ${m.text}`);

it('ตัวอย่าง: GET /lesson16/rooms อ่านชื่อห้องจากฐานข้อมูล', async () => {
  await useLesson.getState().fetchRooms(server.url);
  const { rooms } = useLesson.getState();
  console.log('fetchRooms ได้:', rooms);
  expect(rooms, 'ตาราง Room ควรมี General, Random, Tech (รัน pnpm db:seed หรือยัง?)').toEqual(['General', 'Random', 'Tech']);
});

it('ตัวอย่าง: enter รวมประวัติกับข้อความสดโดยไม่ซ้ำ id', async () => {
  const at = '2026-11-29T09:00:00.000Z';
  const history: SavedMessage[] = [1, 2, 3].map((id) => ({ id, room: 'General', from: 'Alice', text: `ข้อความ ${id}`, at }));
  const live: SavedMessage[] = [3, 4].map((id) => ({ id, room: 'General', from: 'Bob', text: `ข้อความ ${id}`, at }));

  stop = useLesson.getState().start(server.url, 'token-alice');
  const { socket } = useLesson.getState();
  expect(socket, 'start ควรเก็บ socket ลงใน store ก่อนเรียก connect').not.toBeNull();
  const connected = waitFor(socket!, 'connect', 3000);
  useLesson.getState().connect();
  await connected;

  // ส่งข้อความสดตอนที่ enter กำลังรอประวัติ จึงไม่ต้องรอคำตอบของข้อ 1–3
  const room = server.app.get(ChatGateway).server.to('General');
  useLesson.setState({
    fetchHistory: async () => {
      for (const message of live) room.emit('chat:message', message);
      await until(() => useLesson.getState().messages.some((m) => m.id === 4));
      return history;
    },
  });

  console.log('ประวัติ id:', history.map((m) => m.id), ' ข้อความสด id:', live.map((m) => m.id));
  const result = await useLesson.getState().enter(server.url, 'General');
  expect(result, 'enter ควรเข้าห้องก่อนโหลดประวัติ แล้วคืนจำนวนแถวจาก REST').toEqual({ ok: true, count: 3 });
  const merged = useLesson.getState().messages;
  console.log('mergeById ได้ id:', merged.map((m) => m.id));
  expect(merged.map((m) => m.id), 'ประวัติกับข้อความสดควรรวมกัน โดย id ที่ซ้ำเหลือครั้งเดียว').toEqual([1, 2, 3, 4]);
  expect(merged.find((m) => m.id === 3)?.from, 'ถ้า id ซ้ำ ควรเก็บข้อความที่มาทาง socket ไว้').toBe('Bob');

  const earlier = { ...live[0]!, id: 5, at: '2026-11-29T08:59:00.000Z' };
  const received = waitFor(socket!, 'chat:message', 3000);
  room.emit('chat:message', earlier);
  await received;
  expect(useLesson.getState().messages.map((m) => m.id), 'ข้อความเรียงตามเวลา และใช้ id ตัดสินเมื่อเวลาเท่ากัน').toEqual([5, 1, 2, 3, 4]);
});

exercise(1, 'chat:send เก็บลงฐานข้อมูลก่อน แล้วส่งแถวที่เก็บแล้วเข้าห้อง', async () => {
  const alice = await as('Alice');
  const bob = await as('Bob');
  await joinRoom(alice, 'General');
  await joinRoom(bob, 'General');
  const got = collect<SavedMessage>(bob, 'chat:message');
  const errors = collect(alice, 'exception');
  const text = `${MARK} สวัสดีจากฐานข้อมูล`;

  useLesson.setState({ socket: alice, room: 'General' });
  const reply = await useLesson.getState().send(text);
  console.log("Alice ส่ง 'chat:send' ได้ ack:", reply);
  expect(errors.map((e) => (e as { message?: string }).message), "handler พัง (ได้ 'exception'): ดูว่าเรียก this.prisma.message.create ถูกไหม (ห้องต่อด้วยชื่อ ผู้ใช้ต่อด้วย id)").toEqual([]);
  expect(reply?.ok, 'ack ควรเป็น { ok: true, id } (ถ้าได้ NO_ANSWER: handler ไม่ return ค่า หรือ throw ระหว่างเก็บ)').toBe(true);
  const id = (reply as { id?: unknown } | null)?.id;
  expect(typeof id, 'ack ควรมี id ของแถวที่เพิ่งเก็บ (id มาจากฐานข้อมูล ไม่ใช่ตั้งเอง)').toBe('number');

  await until(() => got.some((m) => m.text === text));
  const message = got.find((m) => m.text === text);
  console.log('Bob ได้ chat:message:', message && { id: message.id, from: message.from, text: message.text });
  expect(message, "Bob อยู่ General ควรได้ข้อความนี้ทาง 'chat:message' (this.server.to(room).emit หลังเก็บเสร็จ)").toBeDefined();
  expect(message?.id, 'ข้อความที่ส่งออกไปควรมี id เดียวกับ ack (ถ้าไม่มี id: ส่งก่อนเก็บเสร็จ? ลืม await? หรือไม่ได้ส่งแถวที่ create คืนมา)').toBe(id);

  const row = await prisma.message.findUnique({ where: { id: id as number }, include: { user: true, room: true } });
  console.log('แถวในตาราง Message:', row && `id ${row.id} · userId ${row.userId} (${row.user.name}) · roomId ${row.roomId} (${row.room.name})`);
  expect(row, 'ไม่เจอแถว id นี้ในตาราง Message: เก็บด้วย this.prisma.message.create หรือยัง').not.toBeNull();
  expect({ user: row?.user.name, room: row?.room.name }, 'แถวควรเป็นของ Alice ในห้อง General').toEqual({ user: 'Alice', room: 'General' });
  expect(message, "ข้อความควรเป็น { id, room, from: 'Alice', text, at } โดย at คือ createdAt ของแถว (แปลงด้วย toMessage)").toEqual({ id, room: 'General', from: 'Alice', text, at: row?.createdAt.toISOString() });

  const spoofText = `${MARK} ฉันคือ Bob นะ`;
  const spoof: SendReply = await alice.timeout(2000).emitWithAck('chat:send', { room: 'General', text: spoofText, userId: 2 });
  const spoofRow = spoof.ok ? await prisma.message.findUnique({ where: { id: spoof.id }, include: { user: true } }) : null;
  console.log('Alice แอบใส่ userId: 2 แถวที่เก็บเป็นของ:', spoofRow?.user.name);
  expect(spoofRow?.user.name, 'body มี userId: 2 (Bob) แต่ผู้ส่งต้องมาจาก client.data.user ของ socket ไม่ใช่ body').toBe('Alice');
});

exercise(2, 'GET /lesson16/rooms/:name/messages ได้ข้อความล่าสุด เรียงเก่าไปใหม่', async () => {
  // ห้องทดสอบของ check เอง: ใส่ 5 ข้อความ ห่างกันทีละนาที โดยใส่ไม่เรียงเวลา (id จึงไม่ได้เรียงตามเวลา)
  const name = `check16-${process.pid}-${Date.now()}`;
  const room = await prisma.room.create({ data: { name } });
  try {
    const start = Date.parse('2026-11-29T09:00:00.000Z');
    for (const n of [3, 1, 5, 2, 4]) {
      await prisma.message.create({ data: { text: `${MARK} ข้อความที่ ${n}`, createdAt: new Date(start + n * 60_000), userId: n % 2 === 0 ? 2 : 1, roomId: room.id } });
    }
    const get = async (query: string) => {
      const response = await fetch(`${server.url}/lesson16/rooms/${name}/messages${query}`);
      expect(response.status, `GET ควรตอบ 200 (ได้ ${response.status}: ดู error ใน latest)`).toBe(200);
      return (await response.json()) as SavedMessage[];
    };
    const latest = await get('?limit=3');
    console.log('GET /lesson16/rooms/<ห้องทดสอบ>/messages?limit=3 ได้:', short(latest).map((line) => line.replace(`${MARK} `, '')).join(' | '));
    const texts = latest.map((m) => m.text.replace(`${MARK} `, ''));
    expect(texts, 'ควรได้ 3 อันล่าสุด เรียงจากเก่าไปใหม่ (ได้ 1 2 3 = เอาอันเก่าสุด: orderBy desc ก่อน take; ได้ 5 4 3 = ลืมกลับลำดับ; ได้ลำดับแปลกๆ = เรียงด้วย id: ให้เรียงด้วย createdAt)').toEqual(['ข้อความที่ 3', 'ข้อความที่ 4', 'ข้อความที่ 5']);
    expect(latest[0], "แต่ละอันควรเป็น { id, room, from, text, at } มีชื่อผู้ส่ง (include user แล้วแปลงด้วย toMessage)").toMatchObject({ room: name, from: 'Alice', at: '2026-11-29T09:03:00.000Z' });

    const all = await get('');
    console.log('ไม่ใส่ limit ได้:', all.length, 'ข้อความ');
    expect(all.length, 'ไม่ใส่ limit ควรได้ทั้ง 5 (limit เริ่มต้น 50: ใช้ค่า limit ที่ส่งมา ไม่ตั้งเอง)').toBe(5);
    expect((await get('?limit=1')).map((m) => m.text), 'limit=1 ควรได้อันล่าสุดอันเดียว (take: limit)').toEqual([`${MARK} ข้อความที่ 5`]);

    const tied = await prisma.message.create({
      data: { text: `${MARK} เวลาซ้ำ`, createdAt: new Date(start + 5 * 60_000), userId: 1, roomId: room.id },
    });
    expect((await get('?limit=1'))[0]?.id, 'ถ้าเวลาเท่ากัน ให้ id มากสุดเป็นข้อความล่าสุด (ใส่ id ใน orderBy ต่อจาก createdAt)').toBe(tied.id);

    const empty = await fetch(`${server.url}/lesson16/rooms/${name}-ไม่มีห้องนี้/messages`).then((r) => r.json());
    console.log('ห้องที่ไม่มีได้:', empty);
    expect(empty, 'ห้องที่ไม่มีควรได้ [] (กรองด้วยชื่อห้อง ไม่ใช่เอาทุกห้อง)').toEqual([]);
  } finally {
    await prisma.message.deleteMany({ where: { roomId: room.id } });
    await prisma.room.delete({ where: { id: room.id } });
  }
});

exercise(3, 'fetchHistory ขอประวัติด้วย path และ limit ที่ถูก และ throw เมื่อ server ตอบ error', async () => {
  // server จิ๋วของ check เอง: จด url ที่ถูกขอ, ห้อง Broken ตอบ 500 นอกนั้นตอบข้อความหนึ่งอัน (จึงไม่ต้องรอข้อ 1, 2)
  const seen: string[] = [];
  const sample: SavedMessage[] = [{ id: 7, room: 'General', from: 'Bob', text: 'ยังอยู่ไหม', at: '2026-11-29T09:00:00.000Z' }];
  const http = createServer((req, res) => {
    seen.push(req.url ?? '');
    const broken = req.url?.includes('/Broken/');
    res.writeHead(broken ? 500 : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(broken ? { statusCode: 500, message: 'Internal server error' } : sample));
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  try {
    const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
    const history = await useLesson.getState().fetchHistory(url, 'General');
    console.log("fetchHistory(url, 'General') ขอ:", seen[0]);
    console.log('ได้:', short(history));
    expect(seen[0], `ควรขอ GET /lesson16/rooms/General/messages?limit=${HISTORY_LIMIT} (path สะกดถูกไหม? ใส่ limit ใน query string หรือยัง?)`).toBe(`/lesson16/rooms/General/messages?limit=${HISTORY_LIMIT}`);
    expect(history, 'ควรคืนรายการข้อความที่ server ตอบ (response.json())').toEqual(sample);

    await useLesson.getState().fetchHistory(url, 'Random', 2);
    expect(seen[1], 'ขอ limit 2 ของห้อง Random ควรได้ path ของ Random และ ?limit=2 (ใช้ค่าที่ส่งมา ไม่ใช่ค่าตายตัว)').toBe('/lesson16/rooms/Random/messages?limit=2');

    const broken = await useLesson.getState().fetchHistory(url, 'Broken').then(
      (value) => ({ value }),
      (error: Error) => ({ threw: error.message }),
    );
    console.log('server ตอบ 500: fetchHistory', 'threw' in broken ? `throw: ${broken.threw}` : `คืน: ${JSON.stringify(broken.value)}`);
    expect('threw' in broken, 'server ตอบ 500 แล้ว fetchHistory ควร throw (fetch ไม่ throw เอง: ดู response.ok) ไม่ใช่คืน body ของ error เป็นประวัติ').toBe(true);
    expect('threw' in broken ? broken.threw : '', 'ข้อความของ Error ควรบอก status (500)').toContain('500');
  } finally {
    http.closeAllConnections();
    await new Promise((resolve) => http.close(resolve));
  }
});
