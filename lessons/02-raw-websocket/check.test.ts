// check ของบท 02 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 02
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { closeSocket, listen, openSocket, sendAndWait } from './client.ts';
import Lesson02Module, { EchoServer, WELCOME } from './server.ts';

process.env.LESSON02_WS_PORT = '0'; // เปิด echo server บนพอร์ตว่าง
const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let url = '';
const opened: WebSocket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson02Module);
  url = `ws://127.0.0.1:${server.app.get(EchoServer).port}`;
});
afterAll(() => server.close());
beforeEach(() => {
  server.app.get(EchoServer).tickMs = 5000;
});
afterEach(() => {
  for (const socket of opened.splice(0)) socket.close();
});

// เปิดสายเองโดยไม่ผ่านโค้ดของผู้เรียน และเก็บทุกข้อความไว้ตั้งแต่ก่อนต่อติด
function rawSocket() {
  const socket = new WebSocket(url);
  opened.push(socket);
  const received: string[] = [];
  socket.addEventListener('message', (event) => received.push(String(event.data)));
  const ready = new Promise<void>((resolve) => socket.addEventListener('open', () => resolve()));
  return { socket, received, ready };
}

// รอจนเงื่อนไขเป็นจริง ไม่เกิน ms ที่กำหนด
async function until(condition: () => boolean, ms = 1000) {
  for (let waited = 0; !condition() && waited < ms; waited += 20) await sleep(20);
}

// รอ promise ไม่เกิน ms ที่กำหนด ถ้าเกินให้ fail ด้วยข้อความที่บอก
function within<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([promise, sleep(ms).then(() => Promise.reject(new Error(message)))]);
}

it('ตัวอย่าง: openSocket เปิดสายจนต่อติด', async () => {
  const socket = await openSocket(url);
  opened.push(socket);
  console.log('openSocket ได้: readyState =', socket.readyState);
  console.log('handshake ได้:', server.app.get(EchoServer).handshake);
  expect(socket.readyState).toBe(WebSocket.OPEN);
});

exercise(1, 'listen ได้ทุกข้อความที่ server ส่งมาเอง และหยุดฟังได้', async () => {
  server.app.get(EchoServer).tickMs = 60;
  const socket = new WebSocket(url);
  opened.push(socket);
  const got: unknown[] = [];
  const stop = listen(socket, (text) => got.push(text));
  await within(new Promise((resolve) => socket.addEventListener('open', resolve)), 2000, 'ต่อ echo server ไม่ติด');
  await until(() => got.length >= 3, 1500);

  expect(got[0], 'ข้อความแรกควรเป็น welcome ที่ server ส่งมาเองทันทีที่ต่อติด (ถ้าได้ object แปลว่าส่ง event ทั้งก้อน: ข้อความอยู่ใน event.data)').toBe(WELCOME);
  expect(got.slice(1, 3), 'listen ควรเรียก onText ทุกข้อความ ไม่ใช่แค่ครั้งแรก: ควรได้ tick 1 และ tick 2 ตามมา').toEqual(['tick 1', 'tick 2']);
  stop();
  await sleep(20); // ข้อความที่กำลังมาอยู่ก่อน stop() อาจยังเข้ามาได้
  const atStop = got.length;
  await sleep(250);
  expect(got.length, 'หลังเรียก stop() ไม่ควรได้ข้อความอีก (removeEventListener ต้องใช้ฟังก์ชันตัวเดียวกับตอน add)').toBe(atStop);
});

exercise(2, 'sendAndWait ส่งข้อความ แล้วได้ echo กลับมา', async () => {
  const { socket, received, ready } = rawSocket();
  await ready;
  await until(() => received.length >= 1); // ให้ welcome มาถึงก่อน
  const reply = await within(sendAndWait(socket, 'สวัสดี'), 2000, 'sendAndWait รอนานเกิน 2 วินาทีแต่ไม่ได้คำตอบ: ส่งด้วย socket.send แล้วหรือยัง? และฟัง event ชื่อ "message" สะกดถูกไหม?');
  expect(reply, 'sendAndWait ควรคืนข้อความที่ server ตอบกลับมา (event.data) ไม่ใช่ event ทั้งก้อน').toBe('echo: สวัสดี');
  expect(received, 'server ควรได้ข้อความเดียว และตอบกลับครั้งเดียว').toEqual([WELCOME, 'echo: สวัสดี']);
});

exercise(3, 'closeSocket ปิดสาย รอจนปิดเสร็จ แล้วคืน code', async () => {
  const { socket, ready } = rawSocket();
  await ready;
  await until(() => server.app.get(EchoServer).clients === 1);
  const code = await within(closeSocket(socket, 'เลิกแล้ว'), 2000, 'closeSocket รอนานเกิน 2 วินาที: เรียก socket.close() แล้วหรือยัง?');
  expect(socket.readyState, 'closeSocket ควรรอจน event close มา (readyState 3 = CLOSED) ถ้าได้ 2 แปลว่าคืนค่าตั้งแต่ตอนเพิ่งขอปิด').toBe(WebSocket.CLOSED);
  expect(code, 'closeSocket ควรคืน event.code ของการปิดตามปกติ (ถ้าได้ 1005 แปลว่าเรียก close() โดยไม่ได้ส่ง code)').toBe(1000);
  await until(() => server.app.get(EchoServer).clients === 0);
  expect(server.app.get(EchoServer).clients, 'ฝั่ง server ควรเห็นว่าสายนี้ปิดแล้ว').toBe(0);
  expect(server.app.get(EchoServer).lastClose, 'server ควรได้ code และ reason ที่ส่งไปกับ close').toEqual({ code: 1000, reason: 'เลิกแล้ว' });
});
