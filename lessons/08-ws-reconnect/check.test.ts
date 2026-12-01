// check ของบท 08 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 08
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, sleep } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import { dropAll, startChatServer } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
const initialState = useLesson.getState();
let wss: Awaited<ReturnType<typeof startChatServer>>;
let url = '';

beforeAll(async () => {
  wss = await startChatServer(0); // พอร์ต 0 = ให้ระบบเลือกพอร์ตว่างให้
  const address = wss.address();
  url = `ws://127.0.0.1:${address && typeof address === 'object' ? address.port : 0}`;
});
afterEach(async () => {
  useLesson.getState().close(); // close() ของบทนี้ตั้ง onclose เอง สายจึงไม่ต่อใหม่
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
  dropAll();
  // รอให้สายของ test ก่อนหลุดจาก wss.clients จริง ๆ ก่อนเริ่ม test ถัดไป
  await vi.waitFor(() => {
    expect(wss.clients.size, '\n→ ยังมีสายจาก test ก่อนค้างอยู่: ต้องรอให้ปิดหมดก่อน').toBe(0);
  }, { timeout: 2000 });
});
afterAll(async () => {
  for (const client of wss.clients) client.terminate();
  await new Promise<void>((resolve) => wss.close(() => resolve()));
});

it('ตัวอย่าง: ปิดสายเองแล้ว onclose ถูกเรียก', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ ต่อแล้ว status ยังไม่เป็น "เปิดอยู่": onopen ตั้ง status หรือยัง?').toBe('เปิดอยู่');
  }, { timeout: 2000 });

  useLesson.getState().close();
  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ ปิดสายเองแล้ว status ไม่เป็น "ยังไม่ต่อ": close() ตั้ง onclose ก่อน socket.close() หรือยัง?').toBe('ยังไม่ต่อ');
  }, { timeout: 2000 });
  console.log('ปิดสายเอง ได้:', useLesson.getState().status);

  // ต่อใหม่แล้วตัดสายจากฝั่ง server: บน main status จะค้างที่ "เปิดอยู่" ทั้งที่สายตายแล้ว
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ ต่อใหม่แล้ว status ยังไม่เป็น "เปิดอยู่"').toBe('เปิดอยู่');
  }, { timeout: 2000 });
  const socket = useLesson.getState().socket;
  dropAll();
  await vi.waitFor(() => {
    expect(socket?.readyState, '\n→ dropAll() ยังไม่ตัดสาย: เรียก terminate กับทุก client หรือยัง?').toBe(WebSocket.CLOSED);
  }, { timeout: 2000 });
  await sleep(50); // ให้ onclose ได้ทำงานก่อนอ่าน status
  console.log('หลังสายหลุด status คือ:', useLesson.getState().status);
  await sleep(400); // รอ timer ต่อใหม่ (ถ้ามี) ให้จบก่อน reset store
});

exercise(1, 'หลังสายหลุด ต่อใหม่เองพร้อมนับ attempts', async () => {
  useLesson.getState().connect(url);
  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ ต่อแล้ว status ยังไม่เป็น "เปิดอยู่": onopen ตั้ง status หรือยัง?').toBe('เปิดอยู่');
  }, { timeout: 2000 });

  dropAll();
  await vi.waitFor(() => {
    expect(useLesson.getState().attempts, '\n→ หลังสายหลุด attempts ยังเป็น 0: onclose นับครั้งที่ต่อใหม่หรือยัง (สะกด onclose ถูกไหม?)').toBeGreaterThanOrEqual(1);
    expect(useLesson.getState().status, '\n→ หลังสายหลุด status ไม่กลับมา "เปิดอยู่": ตั้ง setTimeout(() => get().connect(url), 300) แล้วหรือยัง?').toBe('เปิดอยู่');
  }, { timeout: 2000 });

  // ตัดสายซ้ำ ๆ: คำตอบที่ต่อใหม่ทันทีจะวิ่งเป็นลูปจน attempts พุ่ง
  const until = Date.now() + 800;
  while (Date.now() < until) {
    dropAll();
    await sleep(10);
  }
  await vi.waitFor(() => {
    expect(useLesson.getState().status, '\n→ หลังสายหลุดหลายครั้ง status ไม่กลับมา "เปิดอยู่": การต่อใหม่ยังทำงานอยู่ไหม?').toBe('เปิดอยู่');
  }, { timeout: 2000 });
  const attempts = useLesson.getState().attempts;
  console.log('หลังตัดสายซ้ำ attempts คือ:', attempts);
  expect(attempts, `\n→ ต่อใหม่ทันทีโดยไม่หน่วง 300 ms: attempts ควรโตช้า แต่ได้ ${attempts} ครั้ง (ต้องน้อยกว่า 20)`).toBeLessThan(20);
});
