// check ของบท 15 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 15
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { ACK_TIMEOUT_MS, NO_ANSWER, useLesson } from './client.ts';
import Lesson15Module, { ChatGateway, type ChatMessage, type JoinReply, type RoomName, type SendReply, SYSTEM } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
const initialState = useLesson.getState();
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
let stop: (() => void) | undefined;

beforeAll(async () => {
  server = await startLesson(Lesson15Module);
});
afterEach(() => {
  stop?.();
  stop = undefined;
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

// ต่อ /lesson15 เป็นผู้ใช้คนหนึ่ง (token แบบบท 14)
async function as(name: string, url = server.url) {
  const socket = await connectTo(url, '/lesson15', undefined, { token: 'token-' + name.toLowerCase() });
  opened.push(socket);
  return socket;
}

// check ฝั่ง server ขอเข้าห้องด้วย socket ของแต่ละคน
function join(socket: Socket, room: RoomName): Promise<JoinReply> {
  return socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', { room });
}

// emit ไม่รอคำตอบ: ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา
async function until(condition: () => boolean, timeoutMs = 1000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

// พิมพ์ข้อความให้อ่านง่าย: ตัดเวลา at ออก (เปลี่ยนทุกครั้ง)
const short = (messages: ChatMessage[]) => messages.map((m) => `[${m.room}] ${m.from}: ${m.text}`);

it("ตัวอย่าง: 'room:list' ตอบรายชื่อห้อง และ token ผิดต่อไม่ได้", async () => {
  const { start, connect, listRooms } = useLesson.getState();
  stop = start(server.url, 'token-alice');
  const socket = useLesson.getState().socket;
  expect(socket, 'start ควรเก็บ socket ของ /lesson15 ไว้ใน store').not.toBeNull();
  const connected = waitFor(socket!, 'connect', 3000);
  connect();
  await connected;
  const reply = await listRooms();
  const { rooms } = useLesson.getState();
  console.log('listRooms ได้:', rooms);
  expect(reply, "ขอ 'room:list' แล้วควรได้รายชื่อห้องทั้งสามใน ack").toEqual(['General', 'Random', 'Tech']);
  expect(rooms, 'listRooms ควรเก็บรายชื่อจาก ack ไว้ใน state rooms ให้หน้าเว็บแสดงได้').toEqual(reply);
  const mallory = await as('Mallory').then(
    () => 'connect',
    (error: Error) => `connect_error: ${error.message}`,
  );
  console.log('Mallory ต่อ /lesson15 ได้:', mallory);
  expect(mallory, 'token ของ Mallory ไม่อยู่ในตาราง middleware จึงควรปฏิเสธการเชื่อมต่อ')
    .toBe('connect_error: ไม่รู้จัก token นี้');
});

it("ตัวอย่าง: body ผิดกฎของ DTO ไม่มี ack แต่ได้ 'exception' (บท 10)", async () => {
  const alice = await as('Alice');
  const errors = collect(alice, 'exception');
  const reply = await alice
    .timeout(500)
    .emitWithAck('chat:send', { room: 'General', text: '' })
    .then(
      (ack: unknown) => ack,
      () => 'ไม่มี ack ภายใน 500 ms',
    );
  await until(() => errors.length > 0);
  console.log("ส่ง 'chat:send' { room: 'General', text: '' } ได้:", reply);
  const error = errors[0] as { status?: string; message?: string } | undefined;
  console.log("และได้ 'exception':", { status: error?.status, message: error?.message });
  expect(reply, 'text ว่างผิดกฎของ DTO จึงเข้า handler ไม่ได้และไม่มี ack').toBe('ไม่มี ack ภายใน 500 ms');
  expect(errors, "ValidationPipe ควรส่ง 'exception' ให้คนที่ส่ง text ว่าง").toHaveLength(1);
});

exercise(1, "room:join ใส่เข้าห้อง ตอบ ack และบอกทั้งห้องว่าใครเข้ามา", async () => {
  const alice = await as('Alice');
  const bob = await as('Bob');
  const carol = await as('Carol');
  const got = { Alice: collect<ChatMessage>(alice, 'chat:message'), Bob: collect<ChatMessage>(bob, 'chat:message'), Carol: collect<ChatMessage>(carol, 'chat:message') };
  const errors = collect(alice, 'exception');

  const reply = await join(alice, 'General').catch((error: Error) => `ไม่มี ack (${error.message})`);
  console.log("Alice ส่ง 'room:join' { room: 'General' } ได้ ack:", reply);
  expect(errors, "handler พัง (ได้ 'exception'): ดูว่าเรียก this.server.to(...) และ makeMessage ถูกไหม").toEqual([]);
  expect(reply, 'ack ควรเป็น { ok: true, room: ห้องที่ขอ } (ถ้าไม่มี ack ดูว่า return ค่าหรือยัง)').toEqual({ ok: true, room: 'General' });

  await until(() => got.Alice.length > 0);
  console.log('Alice ได้ chat:message:', short(got.Alice));
  expect(got.Alice.length, "Alice ควรได้ข่าวว่าตัวเองเข้าห้อง (ถ้าไม่ได้: join ก่อน emit หรือยัง? ใช้ this.server.to ไม่ใช่ client.to ที่ข้ามคนส่ง? ชื่อ event 'chat:message' ตรงไหม)").toBe(1);
  expect(got.Alice[0], `ข้อความของระบบควรเป็น { room: 'General', from: SYSTEM ('${SYSTEM}'), text: 'Alice เข้าห้อง', at }`).toMatchObject({ room: 'General', from: SYSTEM, text: 'Alice เข้าห้อง' });
  expect(typeof got.Alice[0].at, 'ข้อความควรมี at (สร้างด้วย makeMessage)').toBe('string');

  await join(carol, 'Random');
  await join(bob, 'General');
  await until(() => got.Alice.length > 1 && got.Carol.length > 0);
  await sleep(100);
  console.log('Bob เข้าแล้ว Alice ได้:', short(got.Alice));
  console.log('Carol (Random) ได้:', short(got.Carol));
  expect(short(got.Alice), "Alice อยู่ General ควรได้ 'Bob เข้าห้อง' ด้วย (ชื่อมาจาก client.data.user ของคนที่เข้า)").toEqual(['[General] ระบบ: Alice เข้าห้อง', '[General] ระบบ: Bob เข้าห้อง']);
  expect(short(got.Carol), "Carol อยู่ Random ไม่ควรได้ข่าวของ General (ถ้าได้ แปลว่าส่งหาทั้ง namespace: เลือกห้องด้วย to(room) ก่อน emit)").toEqual(['[Random] ระบบ: Carol เข้าห้อง']);
  expect(short(got.Bob), 'Bob เพิ่งเข้า ได้แค่ข่าวของตัวเอง').toEqual(['[General] ระบบ: Bob เข้าห้อง']);
});

exercise(2, 'chat:send ส่งได้เฉพาะห้องที่อยู่ และ from มาจาก server', () => {
  const gateway = new ChatGateway();
  // server ปลอม: จดว่าส่งอะไรเข้าห้องไหน (ข้อนี้จึงไม่ต้องรอข้อ 1)
  const sent: { room: string; event: string; message: ChatMessage }[] = [];
  gateway.server = { to: (room: string) => ({ emit: (event: string, message: ChatMessage) => sent.push({ room, event, message }) }) } as never;
  // socket ปลอม: Bob อยู่ General, Carol อยู่ Random (middleware เก็บผู้ใช้ไว้แล้ว)
  const bob = { id: 'socket-of-bob', rooms: new Set(['socket-of-bob', 'General']), data: { user: { id: 2, name: 'Bob' } } } as never;
  const carol = { id: 'socket-of-carol', rooms: new Set(['socket-of-carol', 'Random']), data: { user: { id: 3, name: 'Carol' } } } as never;

  const ok = gateway.onSend(bob, { room: 'General', text: 'สวัสดีทุกคน' });
  console.log("Bob (อยู่ General) ส่งเข้า General ได้ ack:", ok);
  console.log('server ส่งออกไป:', sent.map((s) => `${s.event} → ห้อง ${s.room}`), short(sent.map((s) => s.message)));
  expect(ok, 'คนในห้องส่งได้ ควรตอบ { ok: true }').toEqual({ ok: true });
  expect(sent.map((s) => `${s.event} → ${s.room}`), "ควรส่ง 'chat:message' หนึ่งครั้งเข้าห้อง General (this.server.to(room).emit)").toEqual(['chat:message → General']);
  expect(sent[0].message, "ข้อความควรเป็น { room, from: 'Bob', text, at } (from คือชื่อผู้ใช้ ไม่ใช่ socket id; สร้างด้วย makeMessage)").toMatchObject({ room: 'General', from: 'Bob', text: 'สวัสดีทุกคน' });
  expect(typeof sent[0].message.at, 'ข้อความควรมี at (สร้างด้วย makeMessage)').toBe('string');

  const spoof = gateway.onSend(bob, { room: 'General', text: 'ฉันคือ Alice นะ', from: 'Alice' } as never);
  console.log("Bob แอบใส่ from: 'Alice' ได้ ack:", spoof);
  console.log('แอบใส่แล้ว ข้อความที่ออกไป:', short(sent.slice(1).map((s) => s.message)));
  expect(sent[1]?.message.from, "body มี from: 'Alice' แต่ server ควรประทับ 'Bob' (ชื่อต้องมาจาก client.data.user ไม่ใช่ body)").toBe('Bob');

  const outsider = gateway.onSend(carol, { room: 'General', text: 'แอบพูดเข้า General' });
  console.log("Carol (อยู่ Random) ส่งเข้า General ได้ ack:", outsider);
  expect(sent.length, 'Carol ไม่ได้อยู่ General: ห้ามส่งอะไรออกไป (ตรวจ client.rooms ก่อน emit)').toBe(2);
  expect(outsider, "คนนอกห้องควรได้ { ok: false, error: 'ยังไม่ได้อยู่ห้อง General' }").toEqual({ ok: false, error: 'ยังไม่ได้อยู่ห้อง General' });
});

exercise(3, 'sendMessage รอ ack มีเส้นตาย และคืนคำตอบแม้ server ไม่ตอบ', async () => {
  // server จิ๋วของ check เอง: ตอบรับ ปฏิเสธ หรือเงียบตาม text จึงไม่ต้องรอข้อ 1, 2
  const http = createServer();
  const io = new Server(http);
  const seen: unknown[] = [];
  io.of('/lesson15').on('connection', (s) => {
    s.on('chat:send', (body: { text?: string }, ack: (reply: SendReply) => void) => {
      seen.push(body);
      if (body?.text === 'เงียบ') return;
      if (body?.text === 'ปฏิเสธ') ack({ ok: false, error: 'ยังไม่ได้อยู่ห้อง General' });
      else ack({ ok: true });
    });
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  try {
    const alice = await as('Alice', `http://127.0.0.1:${(http.address() as AddressInfo).port}`);
    useLesson.setState({ socket: alice, room: 'General' });
    const hang = ACK_TIMEOUT_MS + 2000;
    const { sendMessage, setText } = useLesson.getState();
    const send = async (text: string) => {
      setText(text);
      let timer: ReturnType<typeof setTimeout> | undefined;
      const deadline = new Promise<{ hang: true }>((resolve) => {
        timer = setTimeout(() => resolve({ hang: true }), hang);
      });
      try {
        return await Promise.race([
          sendMessage().then((reply) => ({ reply }), (error: Error) => ({ threw: error.message })),
          deadline,
        ]);
      } finally {
        clearTimeout(timer);
      }
    };

    const ok = await send('สวัสดี');
    console.log('sendMessage() ได้:', 'reply' in ok ? ok.reply : ok);
    console.log('server จิ๋วได้ body:', seen[0]);
    expect(seen[0], "server ควรได้ 'chat:send' พร้อม body { room, text } (ชื่อ event สะกดถูกไหม?)").toEqual({ room: 'General', text: 'สวัสดี' });
    expect(ok, 'server ตอบ { ok: true } ควรคืน ack นั้น').toEqual({ reply: { ok: true } });
    expect(useLesson.getState().text, 'ส่งสำเร็จแล้วควรล้างข้อความในช่องพิมพ์').toBe('');

    const refused = await send('ปฏิเสธ');
    expect(refused, 'ถ้า server ตอบปฏิเสธ ควรคืน ack พร้อม error จาก server').toEqual({
      reply: { ok: false, error: 'ยังไม่ได้อยู่ห้อง General' },
    });
    expect(useLesson.getState().text, 'ถ้าส่งไม่สำเร็จ ควรเก็บข้อความที่พิมพ์ไว้').toBe('ปฏิเสธ');

    const started = Date.now();
    const silent = await send('เงียบ');
    const waited = Date.now() - started;
    console.log('server เงียบ: sendMessage ได้:', 'reply' in silent ? silent.reply : silent);
    console.log('รอไปประมาณ', Math.round(waited / 1000), 'วินาที');
    expect('hang' in silent, `ค้าง: server ไม่ตอบแล้วรอเกิน ${hang} ms (ตั้งเส้นตายด้วย socket.timeout(ACK_TIMEOUT_MS) หรือยัง?)`).toBe(false);
    expect('threw' in silent, 'หมดเวลาแล้ว sendMessage ไม่ควร throw: จับ error ด้วย try/catch แล้วคืนคำตอบแทน').toBe(false);
    expect(silent, "หมดเวลาควรคืน { ok: false, error: NO_ANSWER }").toEqual({ reply: { ok: false, error: NO_ANSWER } });
    expect(waited, `ควรรอประมาณ ACK_TIMEOUT_MS (${ACK_TIMEOUT_MS} ms) ไม่ใช่ตัดทิ้งทันที`).toBeGreaterThanOrEqual(ACK_TIMEOUT_MS - 200);
  } finally {
    await io.close();
  }
});
