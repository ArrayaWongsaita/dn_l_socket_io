// check ของบท 04 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 04
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import { startEchoServer } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
const initialState = useLesson.getState();
let wss: Awaited<ReturnType<typeof startEchoServer>>;
let url = '';

beforeAll(async () => {
  wss = await startEchoServer(0); // พอร์ต 0 = ให้ระบบเลือกพอร์ตว่างให้
  const address = wss.address();
  url = `ws://127.0.0.1:${address && typeof address === 'object' ? address.port : 0}`;
});
afterEach(() => {
  useLesson.getState().socket?.close();
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
});
afterAll(async () => {
  for (const client of wss.clients) client.terminate();
  await new Promise<void>((resolve) => wss.close(() => resolve()));
});

it('ตัวอย่าง: send ส่งข้อความ ได้ echo กลับมา', async () => {
  const socket = new WebSocket(url);
  useLesson.setState({ socket });
  const replies: string[] = [];
  socket.onmessage = (event) => replies.push(String(event.data));
  await new Promise<void>((resolve) => (socket.onopen = () => resolve()));
  useLesson.getState().send('สวัสดี');
  await vi.waitFor(() => {
    expect(replies, 'ส่งแล้วยังไม่ได้ข้อความกลับมา: รอ echo จาก server').toHaveLength(1);
  }, { timeout: 2000 });
  const [echo] = replies;
  console.log('send แล้วได้:', echo);
  expect(echo, 'server เป็น echo: ส่ง "สวัสดี" ไป ต้องได้ข้อความเดิมกลับมา').toBe('สวัสดี');
});

exercise(1, 'connect เก็บข้อความที่ได้จาก onmessage ลง messages', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    if (!useLesson.getState().status.includes('OPEN')) {
      throw new Error(`status ยังไม่เป็น "เปิดอยู่ (OPEN)" แต่ได้ "${useLesson.getState().status}"`);
    }
  }, { timeout: 2000 });

  useLesson.getState().send('ping');
  await vi.waitFor(() => {
    const messages = useLesson.getState().messages;
    expect(messages, messages.length === 0
      ? 'messages ยังว่าง: connect ตั้ง onmessage หรือยัง? (ชื่อ onmessage สะกดถูกไหม)'
      : `messages ได้ ${JSON.stringify(messages)}: ข้อความอยู่ใน event.data ไม่ใช่ event ทั้งก้อน`).toEqual(['ping']);
  }, { timeout: 2000 });

  useLesson.getState().send('pong');
  await vi.waitFor(() => {
    const messages = useLesson.getState().messages;
    expect(messages, messages.length < 2
      ? `ส่งครั้งที่สองแล้ว messages ยังมีข้อความเดียว (${JSON.stringify(messages)}): ต่อของใหม่เข้ากับของเดิม ไม่ใช่เขียนทับ`
      : `messages ได้ ${JSON.stringify(messages)}: ข้อความต้องเป็น text ใน event.data`).toEqual(['ping', 'pong']);
  }, { timeout: 2000 });
});
