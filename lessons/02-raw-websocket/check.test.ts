// check ของบท 02 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 02
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson02Module, { EchoServer, WELCOME } from './server.ts';

process.env.LESSON02_WS_PORT = '0'; // เปิด echo server บนพอร์ตว่าง
const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let url = '';
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson02Module);
  url = `ws://127.0.0.1:${server.app.get(EchoServer).port}`;
});
afterAll(() => server.close());
beforeEach(() => {
  server.app.get(EchoServer).tickMs = 5000; // ปกติ tick ไม่มารบกวน test
});
afterEach(() => {
  useLesson.getState().socket?.close();
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
});

// รอจนเงื่อนไขเป็นจริง ไม่เกิน ms ที่กำหนด
async function until(condition: () => boolean, ms = 1000) {
  for (let waited = 0; !condition() && waited < ms; waited += 20) await sleep(20);
}

// รอ promise ไม่เกิน ms ที่กำหนด ถ้าเกินให้ fail ด้วยข้อความที่บอก
function within<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([promise, sleep(ms).then(() => Promise.reject(new Error(message)))]);
}

it('ตัวอย่าง: connect ต่อ echo server แล้ว readyState เป็น OPEN', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => expect(useLesson.getState().readyState).toBe(WebSocket.OPEN), { timeout: 2000 });
  console.log('connect ได้: readyState =', useLesson.getState().readyState);
  console.log('handshake ได้:', server.app.get(EchoServer).handshake);
  expect(useLesson.getState().socket, 'connect ควรเก็บ socket ไว้ใน state ด้วย set({ socket })').not.toBeNull();
});

exercise(1, 'connect เก็บทุกข้อความที่ server ส่งมาเองลง messages', async () => {
  server.app.get(EchoServer).tickMs = 60;
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    if (useLesson.getState().messages.length < 3) throw new Error('ยังได้ไม่ครบ 3 ข้อความ');
  }, { timeout: 2000 });
  const got = useLesson.getState().messages;
  expect(got[0], 'ข้อความแรกควรเป็น welcome ที่ server ส่งมาเองทันทีที่ต่อติด (ถ้าได้ [object Object] แปลว่าส่ง event ทั้งก้อน: ข้อความอยู่ใน event.data)').toBe(WELCOME);
  expect(got.slice(1, 3), 'ควรเก็บทุกข้อความ ไม่ใช่แค่ครั้งแรก: ต้องได้ tick 1 และ tick 2 ตามมา (ถ้าได้แต่ welcome ดูว่า listener อยู่ใน open ไหม)').toEqual(['tick 1', 'tick 2']);
});

exercise(2, 'send ส่งข้อความ แล้วคืน echo กลับมา', async () => {
  useLesson.getState().connect(url);
  const socket = useLesson.getState().socket;
  expect(socket, 'connect ต้องทำงานก่อน: เก็บ socket ลง state ด้วย set({ socket })').not.toBeNull();
  // รอ welcome ด้วยหูฟังของ check เอง (ไม่พึ่ง messages ของข้อ 1) จะได้ไม่เอา welcome ไปเป็นคำตอบ
  const welcome = new Promise<string>((resolve) => socket!.addEventListener('message', (event) => resolve(String(event.data)), { once: true }));
  await within(welcome, 2000, 'ต่อ echo server ไม่ติด: ยังไม่ได้ welcome จาก server');
  const reply = await within(useLesson.getState().send('สวัสดี'), 2000, 'send รอนานเกิน 2 วินาทีแต่ไม่ได้คำตอบ: ส่งด้วย socket.send แล้วหรือยัง? และฟัง event ชื่อ "message" สะกดถูกไหม?');
  expect(reply, 'send ควรคืนข้อความที่ server ตอบกลับมา (event.data) ไม่ใช่ event ทั้งก้อน').toBe('echo: สวัสดี');
});

exercise(3, 'disconnect ปิดสาย รอจนปิดเสร็จ แล้ว readyState เป็น CLOSED', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => expect(useLesson.getState().readyState).toBe(WebSocket.OPEN), { timeout: 2000 });
  await until(() => server.app.get(EchoServer).clients === 1);
  await within(useLesson.getState().disconnect('เลิกแล้ว'), 2000, 'disconnect รอนานเกิน 2 วินาที: เรียก socket.close แล้วฟัง event close หรือยัง?');
  expect(useLesson.getState().readyState, 'disconnect ควรรอจน event close มา (readyState 3 = CLOSED) ถ้าได้ 2 แปลว่าคืนค่าตั้งแต่ตอนเพิ่งขอปิด').toBe(WebSocket.CLOSED);
  await until(() => server.app.get(EchoServer).clients === 0);
  expect(server.app.get(EchoServer).lastClose, 'server ควรได้ code และ reason ที่ส่งไปกับ close (ถ้าได้ 1005 แปลว่าเรียก close() โดยไม่ได้ส่ง code)').toEqual({ code: 1000, reason: 'เลิกแล้ว' });
});
