// check ของบท 04 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 04
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { connectLesson, sayHello, waitForConnect } from './client.ts';
import Lesson04Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson04Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// socket ของ check เอง: ต่อเข้า /lesson04 แบบปกติ (polling ก่อน แล้ว upgrade) และไม่ reconnect
function lessonSocket(): Socket {
  const socket = io(`${server.url}/lesson04`, { forceNew: true, reconnection: false });
  opened.push(socket);
  return socket;
}

// ส่ง event แล้วรอคำตอบไม่เกิน 1 วินาที; ไม่มีคำตอบได้ '(ไม่มีคำตอบ)'
const ask = (socket: Socket, event: string) => socket.timeout(1000).emitWithAck(event).catch(() => '(ไม่มีคำตอบ)');

it('ตัวอย่าง: sayHello ส่ง event hello แล้วได้คำตอบ (และดูว่าต่อด้วย transport อะไร)', async () => {
  const socket = lessonSocket();
  const transports: string[] = [];
  socket.io.on('open', () => {
    transports.push(socket.io.engine.transport.name);
    socket.io.engine.once('upgrade', (transport) => transports.push(transport.name));
  });
  await waitFor(socket, 'connect', 2000);
  for (let waited = 0; transports.length < 2 && waited < 2000; waited += 20) await sleep(20);
  console.log('ต่อครั้งแรกด้วย:', transports[0]);
  console.log('แล้ว upgrade เป็น:', transports[1]);
  const reply = await sayHello(socket);
  console.log('sayHello ได้:', reply);
  expect(reply).toBe('สวัสดีจาก server บท 04');
});

exercise(1, "gateway ตอบ event 'ping' ด้วย 'pong'", async () => {
  const socket = lessonSocket();
  await waitFor(socket, 'connect', 2000);
  const reply = await ask(socket, 'ping');
  expect(reply, "ส่ง 'ping' แล้วควรได้ 'pong' กลับมา (ถ้าได้ '(ไม่มีคำตอบ)' ดูว่าติด @SubscribeMessage แล้ว และชื่อ event สะกดว่า ping ตรงกันไหม)").toBe('pong');
});

exercise(2, 'connectLesson ต่อเข้า namespace lesson04', async () => {
  const socket = connectLesson(server.url);
  opened.push(socket);
  const result = await Promise.race([
    new Promise<string>((resolve) => socket.once('connect', () => resolve('ต่อติด'))),
    new Promise<string>((resolve) => socket.once('connect_error', (error) => resolve(`connect_error: ${error.message}`))),
    sleep(2000).then(() => '(ไม่ต่อเลยภายใน 2 วินาที)'),
  ]);
  const namespace = (socket as unknown as { nsp: string }).nsp; // ชื่อ namespace ที่ socket นี้ต่ออยู่
  expect(namespace, 'socket ควรต่อเข้า namespace /lesson04 (ถ้าได้ "/" แปลว่าลืมต่อชื่อ namespace ท้าย url ถ้าได้ชื่ออื่น ดูการสะกด)').toBe('/lesson04');
  expect(result, 'socket ควรต่อติดเอง (ถ้าได้ "Invalid namespace" ชื่อ namespace สะกดผิด; ถ้าไม่ต่อเลย ดูว่าไม่ได้ปิด autoConnect ไว้)').toBe('ต่อติด');
  expect(await sayHello(socket), 'ต่อแล้วควรคุยกับ gateway บท 04 ได้').toBe('สวัสดีจาก server บท 04');
});

exercise(3, 'waitForConnect รอจนต่อติด แล้วคืน socket.id', async () => {
  const socket = lessonSocket();
  const id = await Promise.race([waitForConnect(socket), sleep(2000).then(() => '(รอนานเกิน 2 วินาที)')]);
  expect(socket.connected, 'ตอนที่ waitForConnect คืนค่า socket ควรต่อติดแล้ว (ถ้ายังไม่ติด แปลว่าคืนค่าเร็วไป ก่อน event connect มา)').toBe(true);
  expect(id, "waitForConnect ควรคืน socket.id (ถ้าได้ '(รอนานเกิน 2 วินาที)' ดูชื่อ event: ฝั่ง client ใช้ 'connect')").toBe(socket.id);
});
