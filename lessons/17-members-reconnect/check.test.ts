// check ของบท 17 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 17
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { joinRoom, leaveRoom } from '../15-chat-rooms/client.ts';
import { keepRoom, watchMembers } from './client.ts';
import Lesson17Module, { ChatGateway, type ChatMessage, type CountReply, type MembersUpdate, type RoomName } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson17Module);
});
afterEach(() => {
  vi.restoreAllMocks();
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// ต่อ /lesson17 เป็นผู้ใช้คนหนึ่ง (token แบบบท 14) ไม่ต่อใหม่เอง
async function as(name: string, url = server.url) {
  const socket = await connectTo(url, '/lesson17', undefined, { token: 'token-' + name.toLowerCase() });
  opened.push(socket);
  return socket;
}

// ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา (condition เป็น async ได้)
async function until(condition: () => boolean | Promise<boolean>, timeoutMs = 2000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (await condition()) return true;
    await sleep(20);
  }
  return condition();
}

// รายชื่อล่าสุดของห้องหนึ่งที่ socket หนึ่งได้รับ
const last = (updates: MembersUpdate[], room: string) => updates.filter((u) => u.room === room).at(-1)?.members;

// เปิด Nest app ของบทนี้อีกตัวที่ปิดและเปิดใหม่บนพอร์ตเดิมได้ (แบบบท 05 ใช้ดู reconnect)
async function openOn(port: number): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [Lesson17Module] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  await app.listen(port, '127.0.0.1');
  return app;
}

// ชื่อผู้ใช้ของทุก socket ที่ server ตัวหนึ่งเห็นในห้องหนึ่ง (check ถามเอง ไม่ใช้ข้อ 1)
async function inRoom(app: INestApplication, room: string): Promise<string[]> {
  const sockets = await app.get(ChatGateway).server.in(room).fetchSockets();
  return sockets.map((socket) => (socket.data.user as { name: string }).name);
}

it('ตัวอย่าง: room:count นับ socket ในห้อง (Alice สองแท็บ + Bob หนึ่งแท็บ)', async () => {
  const tab1 = await as('Alice');
  const tab2 = await as('Alice');
  const bob = await as('Bob');
  for (const socket of [tab1, tab2, bob]) await joinRoom(socket, 'General');
  const reply: CountReply = await bob.timeout(2000).emitWithAck('room:count', { room: 'General' });
  console.log('room:count ได้:', reply);
  expect(reply, 'General มี 3 socket: Alice 2 แท็บ และ Bob 1 แท็บ').toEqual({ room: 'General', sockets: 3 });
});

it('ตัวอย่าง: handleDisconnect มาช้าไป socket ออกจากทุกห้องไปแล้ว', async () => {
  const gateway = server.app.get(ChatGateway);
  const alice = await as('Alice');
  await joinRoom(alice, 'General');
  await joinRoom(alice, 'Random');
  const before = [...(gateway.server.sockets.get(alice.id!)?.rooms ?? [])].map((r) => (r === alice.id ? '<id>' : r));
  console.log('ก่อนหลุด client.rooms:', before);
  expect(before, 'ก่อนหลุด Alice ควรอยู่ใน General กับ Random และห้อง id ของตัวเอง').toEqual(['<id>', 'General', 'Random']);
  gateway.roomsAtDisconnect = ['(ยังไม่ถูกเรียก)'];
  alice.close();
  await until(() => gateway.roomsAtDisconnect[0] !== '(ยังไม่ถูกเรียก)');
  console.log('handleDisconnect เห็น client.rooms:', gateway.roomsAtDisconnect);
  expect(gateway.roomsAtDisconnect, 'เมื่อถึง handleDisconnect แล้ว socket ควรออกจากทุกห้อง').toEqual([]);
});

it('ตัวอย่าง: watchMembers ฟัง room:members แล้วคืน stop', async () => {
  const alice = await as('Alice');
  const got: MembersUpdate[] = [];
  const stop = watchMembers(alice, (update) => got.push(update));
  await joinRoom(alice, 'Tech');
  await until(() => got.length > 0);
  console.log('watchMembers ได้ห้อง:', got[0]?.room);
  expect(got[0]?.room, 'watchMembers ควรได้รับรายชื่อของห้อง Tech').toBe('Tech');
  stop();
  await joinRoom(alice, 'Random');
  await sleep(100);
  console.log('หลัง stop ได้อีกกี่ครั้ง:', got.length - 1);
  expect(got.length, 'หลัง stop แล้ว หูฟังนี้ไม่ควรได้รับ room:members เพิ่ม').toBe(1);
});

exercise(1, 'membersOf คืนชื่อสมาชิกไม่ซ้ำ เรียงตามตัวอักษร (room:members ตอนเข้าและออก)', async () => {
  const gateway = server.app.get(ChatGateway);
  const bob = await as('Bob');
  const tab1 = await as('Alice');
  const tab2 = await as('Alice');
  const carol = await as('Carol');
  const updates = collect<MembersUpdate>(bob, 'room:members');
  await joinRoom(bob, 'General');
  await joinRoom(tab1, 'General');
  await joinRoom(tab2, 'General');
  await joinRoom(carol, 'Random');

  await until(() => last(updates, 'General')?.length === 2);
  console.log('สมาชิก General ที่ Bob เห็น:', last(updates, 'General'));
  expect(last(updates, 'General'), "ควรได้ ['Alice', 'Bob']: ไม่ซ้ำ (Alice สองแท็บนับครั้งเดียว: ตัดซ้ำด้วย Set) เรียงตามตัวอักษร และไม่มี Carol ที่อยู่ Random (ถ้าว่าง: fetchSockets ของห้อง room หรือยัง?)").toEqual(['Alice', 'Bob']);

  const withoutTab1 = await gateway.membersOf('General', tab1.id);
  const withoutBob = await gateway.membersOf('General', bob.id);
  console.log("membersOf('General', id ของแท็บ 1 ของ Alice) ได้:", withoutTab1, " ไม่นับ Bob ได้:", withoutBob);
  expect(withoutTab1, 'ไม่นับแท็บ 1 แต่ Alice ยังอยู่ด้วยแท็บ 2: ควรได้ Alice กับ Bob (ไม่นับเฉพาะ socket ที่ id ตรง ไม่ใช่ตัดทั้งชื่อ)').toEqual(['Alice', 'Bob']);
  expect(withoutBob, 'ไม่นับ socket ของ Bob ควรเหลือ Alice (ใช้ except ที่ส่งมา)').toEqual(['Alice']);

  await leaveRoom(tab1, 'General');
  await leaveRoom(tab2, 'General');
  await until(() => last(updates, 'General')?.length === 1);
  console.log('หลัง Alice ออกทั้งสองแท็บ:', last(updates, 'General'));
  expect(last(updates, 'General'), 'Alice ออกครบสองแท็บแล้วควรเหลือ Bob คนเดียว').toEqual(['Bob']);
});

exercise(2, "'disconnecting' บอกทุกห้องที่คนหลุดเคยอยู่ ว่าสมาชิกเหลือใคร", async () => {
  const alice = await as('Alice');
  const bob = await as('Bob');
  const carol = await as('Carol');
  const bobGot = collect<MembersUpdate>(bob, 'room:members');
  const carolGot = collect<MembersUpdate>(carol, 'room:members');
  await joinRoom(bob, 'General');
  await joinRoom(carol, 'Random');
  await joinRoom(alice, 'General');
  await joinRoom(alice, 'Random');
  const gateway = server.app.get(ChatGateway);
  const announce = vi.spyOn(gateway, 'announce');
  const before = { bob: bobGot.length, carol: carolGot.length };
  const aliceId = alice.id;

  alice.close(); // Alice หลุด (ปิดแท็บ) ไม่ได้ขอออกจากห้อง
  await until(() => bobGot.length > before.bob && carolGot.length > before.carol);
  const toBob = bobGot.slice(before.bob);
  const toCarol = carolGot.slice(before.carol);
  expect(announce.mock.calls.map(([room]) => room).sort(), "ตอน Alice หลุด ควรประกาศเฉพาะ General และ Random (ถ้าไม่มีเลย ลองฟัง 'disconnecting' ตอนที่ client.rooms ยังไม่ว่าง)").toEqual(['General', 'Random']);
  expect(announce.mock.calls.map(([, except]) => except), 'ตอนประกาศให้ทั้งสองห้อง ส่ง id ของ Alice ให้ announce ไม่นับแท็บที่กำลังหลุด').toEqual([aliceId, aliceId]);
  expect(last(toBob, 'General'), 'Bob ควรได้รับ room:members ของ General หลัง Alice หลุด').toBeDefined();
  expect(last(toCarol, 'Random'), 'Carol ควรได้รับ room:members ของ Random หลัง Alice หลุด').toBeDefined();
  console.log('Alice หลุด · General เหลือ:', last(toBob, 'General'));
  console.log('Alice หลุด · Random เหลือ:', last(toCarol, 'Random'));
});

exercise(3, 'keepRoom ขอเข้าห้องที่อยู่ตอนนั้นซ้ำหลัง reconnect และ stop ถอดหูฟังตัวเดิม', async () => {
  let app: INestApplication | undefined = await openOn(0);
  const port = Number(new URL(await app.getUrl()).port);
  const url = `http://127.0.0.1:${port}`;
  // socket แบบหน้าเว็บ: ต่อใหม่เองได้ (เร็วๆ: รอ 100 ms ก่อนลองครั้งแรก ไม่เกิน 200 ms)
  const alice = io(`${url}/lesson17`, {
    forceNew: true,
    transports: ['websocket'],
    autoConnect: false,
    reconnectionDelay: 100,
    reconnectionDelayMax: 200,
    randomizationFactor: 0,
    auth: { token: 'token-alice' },
  });
  opened.push(alice);
  const seen: string[] = [];
  const mine = () => seen.push('connect');
  alice.on('connect', mine); // หูฟังของ check เอง stop ต้องไม่ถอดตัวนี้
  const listeners = () => alice.listeners('connect').length + alice.io.listeners('reconnect').length;
  const before = listeners();

  let current: RoomName | null = null;
  try {
    const stop = keepRoom(alice, () => current);
    alice.connect();
    expect(await until(() => alice.connected), 'Alice ควรเชื่อมต่อ server ได้ครั้งแรก').toBe(true);
    await joinRoom(alice, 'General');
    current = 'General';
    await leaveRoom(alice, 'General');
    await joinRoom(alice, 'Random');
    current = 'Random';
    const idBefore = alice.id;

    await app.close(); // สายหลุด: ห้องของทุก socket หายไป
    app = undefined;
    await sleep(450);
    const again = await openOn(port); // server กลับมาที่พอร์ตเดิม ยังไม่มีใครอยู่ห้องไหน
    app = again;
    await until(() => alice.connected, 3000);
    expect(alice.connected, 'Socket.IO ควรต่อใหม่เองเมื่อ server กลับมา (บท 05)').toBe(true);
    expect(alice.id, 'หลังต่อใหม่ Alice ควรได้ socket id ใหม่').not.toBe(idBefore);
    await until(async () => (await inRoom(again, 'Random')).includes('Alice'), 2000);
    const random = await inRoom(again, 'Random');
    const general = await inRoom(again, 'General');
    console.log('ต่อใหม่แล้ว id เปลี่ยน:', idBefore !== alice.id);
    console.log('หลังต่อใหม่ Random:', random, 'General:', general);
    expect(general, 'Alice กลับเข้า General ห้องตอนเริ่ม: ถาม getRoom() ข้างใน handler ทุกครั้งที่ต่อติด ไม่ใช่ครั้งเดียวตอนเรียก keepRoom').not.toContain('Alice');
    expect(random, "หลังต่อใหม่ Alice ควรอยู่ Random อีกครั้ง (ถ้าไม่อยู่ห้องไหนเลย: ฟัง 'connect' ทุกครั้งที่ต่อติด แล้ว joinRoom หรือยัง?)").toContain('Alice');

    const bob = await as('Bob', url);
    await joinRoom(bob, 'Random');
    const got = collect<ChatMessage>(alice, 'chat:message');
    await bob.timeout(2000).emitWithAck('chat:send', { room: 'Random', text: 'ยังอยู่ไหม' });
    await until(() => got.some((m) => m.text === 'ยังอยู่ไหม'), 1000);
    const message = got.find((m) => m.text === 'ยังอยู่ไหม');
    console.log('Alice ได้ข้อความ:', message && `${message.from}: ${message.text}`);
    expect(message, 'Alice กลับเข้า Random แล้วควรได้ข้อความของ Bob อีก').toBeDefined();

    stop();
    console.log('หลัง stop หูฟัง connect เหลือ:', alice.listeners('connect').length, '(ของ check เอง)');
    expect(listeners(), "stop ควรถอดหูฟังที่ keepRoom ตั้งไว้ออก ให้เหลือเท่าก่อนเรียก keepRoom (off ด้วย handler ตัวเดิม)").toBe(before);
    expect(alice.listeners('connect'), "stop ต้องไม่ถอดหูฟัง 'connect' ของคนอื่น (socket.off('connect') ไม่ใส่ handler ถอดทุกตัว)").toContain(mine);
  } finally {
    opened.splice(0).forEach((socket) => socket.close());
    await app?.close();
  }
});
