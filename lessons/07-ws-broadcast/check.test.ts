// check ของบท 07 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 07
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { WebSocket as ServerSocket } from 'ws';
import { exercises } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import { lastOpenCount, startChatServer } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
const initialState = useLesson.getState();
let wss: Awaited<ReturnType<typeof startChatServer>>;
let url = '';

beforeAll(async () => {
  wss = await startChatServer(0); // พอร์ต 0 = ให้ระบบเลือกพอร์ตว่างให้
  const address = wss.address();
  url = `ws://127.0.0.1:${address && typeof address === 'object' ? address.port : 0}`;
});
afterEach(async () => {
  useLesson.getState().socket?.close();
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
  for (const client of wss.clients) client.terminate();
  // รอให้สายของ test ก่อนหลุดจาก wss.clients จริง ๆ ก่อนเริ่ม test ถัดไป
  await vi.waitFor(() => {
    expect(wss.clients.size, 'ยังมีสายจาก test ก่อนค้างอยู่: ต้องรอให้ปิดหมดก่อน').toBe(0);
  }, { timeout: 2000 });
});
afterAll(async () => {
  for (const client of wss.clients) client.terminate();
  await new Promise<void>((resolve) => wss.close(() => resolve()));
});

function connect(): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url);
    socket.onopen = () => resolve(socket);
    socket.onerror = () => reject(new Error('ต่อ server ไม่ได้: startChatServer เปิด server ที่พอร์ตที่ให้มาหรือยัง?'));
  });
}

it('ตัวอย่าง: ต่อคนเดียวแล้วส่ง ได้ข้อความของตัวเองคืนมา', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    if (!useLesson.getState().status.includes('OPEN')) {
      throw new Error(`status ยังไม่เป็น "เปิดอยู่ (OPEN)" แต่ได้ "${useLesson.getState().status}"`);
    }
  }, { timeout: 2000 });
  await vi.waitFor(() => {
    expect(lastOpenCount(), 'ตอนมีสายเปิดอยู่ 1 สาย lastOpenCount ควรเป็น 1: ตัวอย่างนับ wss.clients ที่ readyState OPEN หรือยัง?').toBe(1);
  }, { timeout: 2000 });
  console.log('นับสายที่เปิดอยู่ ได้:', lastOpenCount());

  useLesson.getState().sendChat('hi');
  await vi.waitFor(() => {
    const messages = useLesson.getState().messages;
    expect(messages.length, messages.length === 0
      ? 'ส่งแล้วยังไม่ได้ข้อความกลับมา: รอ server ตอบ'
      : `ได้ ${messages.length} ข้อความ: คนเดียวในห้องควรได้ครั้งเดียว (อย่าส่งซ้ำทั้ง socket.send และลูป)`).toBe(1);
  }, { timeout: 2000 });

  const [reply] = useLesson.getState().messages;
  console.log('ส่งคนเดียว ได้คืนมา:', JSON.stringify(reply));
  expect(reply, 'คนเดียวในห้องส่ง "hi" ต้องได้ข้อความของตัวเองคืนมา').toMatchObject({ type: 'chat', text: 'hi' });
  expect(typeof reply.at, 'server ต้องเติม at เป็นตัวเลข (ms) ตอนตอบ').toBe('number');
});

exercise(1, 'A ส่งแล้ว B (และ A) ต้องได้ข้อความ', async () => {
  const a = await connect();
  const b = await connect();
  const inboxA: object[] = [];
  const inboxB: object[] = [];
  a.onmessage = (event) => inboxA.push(JSON.parse(String(event.data)));
  b.onmessage = (event) => inboxB.push(JSON.parse(String(event.data)));

  // สายที่ปิด/กำลังปิดแต่ยังค้างใน wss.clients: send ไปหาสายนี้จะพัง
  const staleSends: string[] = [];
  const stale = (readyState: number) =>
    ({ readyState, send: (data: string) => staleSends.push(String(data)) }) as unknown as ServerSocket;
  const closed = stale(ServerSocket.CLOSED);
  const closing = stale(ServerSocket.CLOSING);
  wss.clients.add(closed);
  wss.clients.add(closing);
  try {
    a.send(JSON.stringify({ type: 'chat', text: 'hi' }));
    await vi.waitFor(() => {
      expect(inboxB.length, 'B ไม่ได้ข้อความ: วนส่งให้ทุกคนใน wss.clients แล้วหรือยัง (ส่งเฉพาะสายที่ readyState === WebSocket.OPEN; สะกดชื่อ readyState ถูกไหม)').toBeGreaterThan(0);
    }, { timeout: 4000 });

    console.log('A ส่ง "hi" แล้ว B ได้:', JSON.stringify(inboxB[0]));
    expect(inboxB, 'B ควรได้ข้อความครั้งเดียว (ไม่ใช่ซ้ำ)').toHaveLength(1);
    expect(inboxB[0], 'B ต้องได้ JSON ที่มี type "chat" กับ text "hi"').toMatchObject({ type: 'chat', text: 'hi' });
    expect(typeof (inboxB[0] as { at?: unknown }).at, 'ข้อความที่ส่งต่อต้องมี at เป็นตัวเลข (ms) เหมือนบท 06').toBe('number');
    expect(inboxA, 'A (คนส่ง) ต้องได้ข้อความของตัวเองด้วย: วนส่งทุกสายใน wss.clients รวมคนส่ง').toHaveLength(1);
    expect(staleSends, 'มีสายที่ปิด/กำลังปิดค้างใน wss.clients: ต้องเช็ก readyState === WebSocket.OPEN ก่อน send ไม่อย่างนั้น send จะ throw').toEqual([]);
  } finally {
    wss.clients.delete(closed);
    wss.clients.delete(closing);
    a.close();
    b.close();
  }
});
