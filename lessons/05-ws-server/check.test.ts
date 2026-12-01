// check ของบท 05 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 05
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { exercises } from '../../kit/check.ts';
import { startEchoServer } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let wss: Awaited<ReturnType<typeof startEchoServer>>;
let url = '';

const readyText: Record<number, string> = { 0: 'กำลังต่อ (CONNECTING)', 1: 'เปิดอยู่ (OPEN)', 2: 'กำลังปิด (CLOSING)', 3: 'ปิด (CLOSED)' };

function connect(): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.onopen = () => resolve(socket);
    socket.onerror = () => reject(new Error('ต่อ server ไม่ได้: startEchoServer เปิด server ที่พอร์ตที่ให้มาหรือยัง?'));
  });
}

beforeAll(async () => {
  wss = await startEchoServer(0); // พอร์ต 0 = ให้ระบบเลือกพอร์ตว่างให้
  const address = wss.address();
  url = `ws://127.0.0.1:${address && typeof address === 'object' ? address.port : 0}`;
});
afterAll(async () => {
  for (const client of wss.clients) client.terminate();
  await new Promise<void>((resolve) => wss.close(() => resolve()));
});

it('ตัวอย่าง: เปิด server แล้ว client ต่อได้', async () => {
  const socket = await connect();
  const status = readyText[socket.readyState];
  console.log('server เปิดแล้ว ต่อได้:', status);
  expect(status, 'client ต่อ server ที่ startEchoServer เปิดไว้ไม่สำเร็จ').toBe('เปิดอยู่ (OPEN)');
  socket.close();
});

exercise(1, 'server ตอบทุกข้อความด้วยข้อความเดิม', async () => {
  const socket = await connect();
  const replies: unknown[] = [];
  socket.onmessage = (event) => replies.push(event.data);
  socket.send('hello');
  await vi.waitFor(() => {
    expect(replies.length, 'ส่ง "hello" ไปแล้วไม่มีข้อความกลับมา: wss.on("connection", ...) แล้วฟัง "message" ของ socket หรือยัง?').toBeGreaterThan(0);
  }, { timeout: 2000 });
  expect(typeof replies[0], 'ข้อความที่ได้ไม่ใช่ text แต่เป็น binary: data ที่ได้จาก "message" เป็น Buffer ต้องแปลงด้วย String(data) ก่อน send').toBe('string');
  expect(replies[0], 'server ต้องตอบด้วยข้อความเดิมที่ client ส่งไป').toBe('hello');

  socket.send('world');
  await vi.waitFor(() => {
    expect(replies.length, 'ส่ง "world" ไปแล้วไม่มีข้อความกลับมา: ต้องตอบทุกข้อความ ไม่ใช่แค่ครั้งแรก').toBeGreaterThan(1);
  }, { timeout: 2000 });
  expect(replies[1], 'server ต้องตอบด้วยข้อความเดิมที่ client ส่งไป').toBe('world');
  socket.close();
});
