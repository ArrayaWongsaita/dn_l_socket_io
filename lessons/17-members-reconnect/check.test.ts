// check ของบท 17 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 17
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson17Module, { ChatGateway, type CountReply, type MembersUpdate, type RoomName } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts', 'server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
const initialState = useLesson.getState();
let stopStore: (() => void) | undefined;
let restartApp: INestApplication | undefined;

beforeAll(async () => {
  server = await startLesson(Lesson17Module);
});
afterEach(async () => {
  stopStore?.();
  stopStore = undefined;
  opened.splice(0).forEach((socket) => socket.close());
  await restartApp?.close();
  restartApp = undefined;
  vi.restoreAllMocks();
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

// ต่อ /lesson17 เป็นผู้ใช้คนหนึ่ง (token แบบบท 14) ไม่ต่อใหม่เอง
async function as(name: string, url = server.url) {
  const socket = await connectTo(url, '/lesson17', undefined, { token: 'token-' + name.toLowerCase() });
  opened.push(socket);
  return socket;
}

const joinRoom = (socket: Socket, room: RoomName) => socket.timeout(2000).emitWithAck('room:join', { room });
const leaveRoom = (socket: Socket, room: RoomName) => socket.timeout(2000).emitWithAck('room:leave', { room });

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
  restartApp = app;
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

it('ตัวอย่าง: watchMembers เก็บรายชื่อห้องที่เลือก แล้ว stop ถอดหูฟัง', async () => {
  const alice = await as('Alice');
  const bob = await as('Bob');
  useLesson.setState({ socket: alice, room: 'Tech' });
  stopStore = useLesson.getState().watchMembers();

  const firstUpdate = waitFor<MembersUpdate>(alice, 'room:members', 2000);
  const [update] = await Promise.all([firstUpdate, joinRoom(alice, 'Tech')]);
  const { room, members } = useLesson.getState();
  console.log('watchMembers ได้:', { room, members });
  expect(update.room, 'server ควรส่งรายชื่อของห้อง Tech หลังเข้าห้อง').toBe('Tech');
  expect(members, 'watchMembers ควรเก็บรายชื่อของห้อง Tech แม้รายชื่อจะว่าง').toEqual(update.members);

  stopStore();
  stopStore = undefined;
  const nextUpdate = waitFor<MembersUpdate>(alice, 'room:members', 2000);
  const [afterStop] = await Promise.all([nextUpdate, joinRoom(bob, 'Tech')]);
  expect(afterStop.room, 'Alice ยังอยู่ใน Tech จึงควรได้รับ event เมื่อ Bob เข้าห้อง').toBe('Tech');
  console.log('หลัง stop รายชื่อใน store ยังเท่าเดิม:', useLesson.getState().members === members);
  expect(useLesson.getState().members, 'หลัง stop รายชื่อใน store ควรคงเดิม เพราะถอดหูฟังตัวเดิมแล้ว').toBe(members);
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
  const ready = await until(() => bobGot.length >= 2 && carolGot.length >= 2);
  expect(ready, 'Bob กับ Carol ควรได้รับรายชื่อเมื่อเข้าห้องเองและเมื่อ Alice เข้ามา').toBe(true);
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

exercise(3, 'start ขอเข้าห้องที่เลือกซ้ำหลัง reconnect และ stop ถอดหูฟังตัวเดิม', async () => {
  const app = await openOn(0);
  const port = Number(new URL(await app.getUrl()).port);
  const url = 'http://127.0.0.1:' + port;
  stopStore = useLesson.getState().start(url, 'token-alice', {
    transports: ['websocket'],
    reconnectionDelay: 100,
    reconnectionDelayMax: 200,
    randomizationFactor: 0,
  });
  const alice = useLesson.getState().socket!;
  const mine = () => {};
  const sent: string[] = [];
  alice.on('connect', mine);
  alice.onAnyOutgoing((event) => sent.push(event));

  useLesson.getState().connect();
  expect(await until(() => useLesson.getState().connected), 'Alice ควรต่อติดครั้งแรกหลังเรียก connect').toBe(true);
  expect(sent, 'ถ้ายังไม่ได้เลือกห้อง ตอนต่อติดครั้งแรกไม่ควรส่งคำขอเข้าห้อง').not.toContain('room:join');
  expect(await useLesson.getState().loadRooms(), 'ขอรายชื่อห้องหลังต่อติดแล้วควรได้ ack').toBeNull();
  expect(useLesson.getState().rooms, 'room:list ควรเติมชื่อห้องให้ปุ่มบนหน้าเว็บ').toEqual(['General', 'Random', 'Tech']);

  const enteringGeneral = useLesson.getState().changeRoom('General');
  const switchingToRandom = useLesson.getState().changeRoom('Random');
  expect(await enteringGeneral, 'Alice ควรเข้าห้อง General ได้').toBeNull();
  expect(await switchingToRandom, 'Alice ควรออกจาก General แล้วเข้า Random ได้').toBeNull();
  expect(await inRoom(app, 'General'), 'สลับห้องก่อน ack แรกมา ก็ควรออกจาก General ได้').not.toContain('Alice');
  expect(useLesson.getState().members, 'สมาชิกอาจว่าง แต่การเข้าห้อง Random ควรได้รับ room:members').not.toBeNull();
  const idBefore = alice.id;

  await app.close(); // สายหลุด: ห้องของทุก socket หายไป
  restartApp = undefined;
  expect(await until(() => !useLesson.getState().connected), 'ตอนสายหลุด state ควรบอกว่าตัดการเชื่อมต่อแล้ว').toBe(true);
  expect(useLesson.getState().room, 'ตอนหลุดควรจำไว้ว่า Alice เลือก Random').toBe('Random');
  expect(useLesson.getState().members, 'ตอนหลุดต้องล้างรายชื่อ รอ room:members หลังกลับเข้าห้อง').toBeNull();
  await sleep(450);
  const again = await openOn(port); // server กลับมาที่พอร์ตเดิม ยังไม่มีใครอยู่ห้องไหน
  expect(await until(() => useLesson.getState().connected, 3000), 'Socket.IO ควรต่อใหม่เองเมื่อ server กลับมา (บท 05)').toBe(true);
  expect(alice.id, 'หลังต่อใหม่ Alice ควรได้ socket id ใหม่').not.toBe(idBefore);
  await until(async () => (await inRoom(again, 'Random')).includes('Alice'));
  const random = await inRoom(again, 'Random');
  const general = await inRoom(again, 'General');
  console.log('ต่อใหม่แล้ว id เปลี่ยน:', idBefore !== alice.id);
  console.log('หลังต่อใหม่ Random:', random, 'General:', general);
  expect(general, 'ถ้ากลับเข้า General ให้ลองอ่าน room จาก store ข้างใน handler ทุกครั้งที่ต่อติด').not.toContain('Alice');
  expect(random, "หลังต่อใหม่ Alice ควรอยู่ Random (ดูว่าใช้ on ฟัง 'connect' ทุกครั้ง และสะกด 'room:join' ตรงกัน)").toContain('Alice');

  const bob = await as('Bob', url);
  await joinRoom(bob, 'Random');
  await bob.timeout(2000).emitWithAck('chat:send', { room: 'Random', text: 'ยังอยู่ไหม' });
  await until(() => useLesson.getState().messages.some((message) => message.text === 'ยังอยู่ไหม'));
  const message = useLesson.getState().messages.find((message) => message.text === 'ยังอยู่ไหม');
  console.log('Alice ได้ข้อความ:', message && message.from + ': ' + message.text);
  expect(message, 'Alice กลับเข้า Random แล้ว store ควรได้ข้อความของ Bob อีก').toMatchObject({ from: 'Bob', room: 'Random' });

  stopStore();
  stopStore = undefined;
  console.log('หลัง stop หูฟัง connect เหลือ:', alice.listeners('connect').length, '(ของ check เอง)');
  expect(alice.listeners('connect'), "stop ควรถอดเฉพาะหูฟังของ store (ใช้ off กับ handler ตัวเดิม และเก็บหูฟังของ check ไว้)").toEqual([mine]);
  expect(alice.io.listeners('reconnect'), 'ถ้าตั้งหูฟังไว้ที่ Manager ให้ stop ถอดหูฟังนั้นออกด้วย').toHaveLength(0);
});
