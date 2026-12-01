// check ของบท 06 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 06
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import { lastRaw, startChatServer } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
const initialState = useLesson.getState();
let wss: Awaited<ReturnType<typeof startChatServer>>;
let url = '';

beforeAll(async () => {
  wss = await startChatServer(0); // พอร์ต 0 = ให้ระบบเลือกพอร์ตว่างให้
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

it('ตัวอย่าง: sendChat ส่ง JSON ไป server อ่านเป็น object ได้', async () => {
  const socket = new WebSocket(url);
  useLesson.setState({ socket });
  const replies: string[] = [];
  socket.onmessage = (event) => replies.push(String(event.data));
  await new Promise<void>((resolve) => (socket.onopen = () => resolve()));
  useLesson.getState().sendChat('สวัสดี');
  await vi.waitFor(() => {
    expect(replies, 'ส่งแล้วยังไม่ได้ข้อความกลับมา: รอ server ตอบ').toHaveLength(1);
  }, { timeout: 2000 });

  console.log('sendChat ส่งไปเป็น:', lastRaw());
  expect(lastRaw(), 'sendChat ต้องส่ง JSON.stringify ของ { type: "chat", text } ไปให้ server').toBe(JSON.stringify({ type: 'chat', text: 'สวัสดี' }));
  const reply = JSON.parse(replies[0]);
  expect(reply, 'server ตอบกลับมาเป็น JSON ที่มี type กับ text เดิม').toMatchObject({ type: 'chat', text: 'สวัสดี' });
  expect(typeof reply.at, 'server ต้องเติม at เป็นตัวเลข (ms) ตอนตอบ').toBe('number');
});

exercise(1, 'connect เก็บข้อความที่ได้จาก server เป็น object ลง messages', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    if (!useLesson.getState().status.includes('OPEN')) {
      throw new Error(`status ยังไม่เป็น "เปิดอยู่ (OPEN)" แต่ได้ "${useLesson.getState().status}"`);
    }
  }, { timeout: 2000 });

  useLesson.getState().sendChat('hi');
  await vi.waitFor(() => {
    const messages = useLesson.getState().messages;
    const got = messages[0];
    expect(messages.length, messages.length === 0
      ? 'messages ยังว่าง: ตั้ง socket.onmessage แล้วข้างใน set({ messages: [...] }) หรือยัง? (ชื่อ onmessage สะกดถูกไหม; ถ้าตั้งแล้วบนหน้าจอมี error ให้เช็กว่าข้างในไม่ได้ throw)'
      : `messages ได้ ${JSON.stringify(messages)}: ต้องเก็บไว้ใน messages`).toBeGreaterThan(0);
    expect(typeof got, typeof got === 'string'
      ? `messages[0] เป็น string (${JSON.stringify(got)}): ข้อความที่ได้จากสายเป็น string ต้องแปลงกลับเป็น object ด้วย JSON.parse ก่อนเก็บ`
      : `messages[0] ไม่ใช่ object: ได้ ${JSON.stringify(got)}`).toBe('object');
    expect(got, `messages[0] ได้ ${JSON.stringify(got)}: ต้องเป็น object ที่มี type "chat" กับ text "hi"`)
      .toEqual(expect.objectContaining({ type: 'chat', text: 'hi' }));
  }, { timeout: 4000 });

  useLesson.getState().sendChat('yo');
  await vi.waitFor(() => {
    const messages = useLesson.getState().messages;
    expect(messages.length, messages.length < 2
      ? `messages ได้ ${JSON.stringify(messages)}: ข้อความใหม่ต้องต่อท้ายของเดิม ไม่ใช่เขียนทับ`
      : 'messages ต้องเก็บทั้งสองข้อความ').toBe(2);
    expect(messages[1], `messages[1] ได้ ${JSON.stringify(messages[1])}: ต้องเป็น object ของข้อความที่สอง`)
      .toEqual(expect.objectContaining({ type: 'chat', text: 'yo' }));
  }, { timeout: 4000 });
});
