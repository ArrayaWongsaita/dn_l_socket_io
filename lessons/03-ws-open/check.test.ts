// check ของบท 03 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 03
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

it('ตัวอย่าง: describe อ่าน readyState แล้วบอกว่ากำลังต่อ', () => {
  useLesson.setState({ socket: new WebSocket(url) });
  useLesson.getState().describe();
  const { status } = useLesson.getState();
  console.log('readyState หลังสร้าง:', status);
  expect(status, 'ทันทีหลัง new WebSocket สายยังไม่เปิด (readyState 0): describe ควรบอก "กำลังต่อ (CONNECTING)"').toBe('กำลังต่อ (CONNECTING)');
});

exercise(1, 'connect เปิดสาย และรอจน status เป็น OPEN', async () => {
  let error = '';
  try {
    useLesson.getState().connect(url);
  } catch (caught) {
    error = String(caught);
  }
  expect(error, `connect พังตั้งแต่ยังไม่ทันต่อ: ${error} (ที่อยู่ของ WebSocket ต้องขึ้นต้นด้วย ws:// หรือ wss://)`).toBe('');
  const { socket } = useLesson.getState();
  expect(socket, 'connect ควรเก็บสายที่สร้างไว้ใน state ชื่อ socket ด้วย set({ socket })').not.toBeNull();
  await vi.waitFor(() => {
    if (!useLesson.getState().status.includes('OPEN')) {
      throw new Error(`status ยังไม่เป็น "เปิดอยู่ (OPEN)" แต่ได้ "${useLesson.getState().status}" (ตั้ง onopen แล้วหรือยัง? ชื่อ onopen สะกดถูกไหม?)`);
    }
  }, { timeout: 2000 });
  expect(socket!.readyState, 'หลังสายเปิด readyState ของ socket ต้องเป็น 1 (OPEN)').toBe(1);
  expect(useLesson.getState().status, 'status ต้องมีคำว่า OPEN').toContain('OPEN');
});
