// check ของบท 02 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson02Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
const initialState = useLesson.getState();
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson02Module);
});
afterEach(() => {
  useLesson.getState().stopPolling();
  vi.useRealTimers();
  vi.restoreAllMocks();
  useLesson.setState(initialState, true);
});
afterAll(() => server.close());

const postNotice = (text: string) => fetch(`${server.url}/lesson02/notice`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ text }),
});
const readRequests = async () => {
  const response = await fetch(`${server.url}/lesson02/stats`);
  const { requests } = await response.json();
  return requests as number;
};

it('ตัวอย่าง: loadNotice ขอประกาศจาก server หนึ่งครั้ง', async () => {
  const text = 'พรุ่งนี้ห้องสมุดเปิดตามปกติ';
  const response = await postNotice(text);
  const { version } = await response.json();
  await useLesson.getState().loadNotice(server.url);
  const { notice } = useLesson.getState();
  console.log('loadNotice ได้:', JSON.stringify(notice));
  expect(notice, 'loadNotice ควรเก็บทั้ง text และ version จาก GET /lesson02/notice').toEqual({ text, version });
});

exercise(1, 'ถามประกาศซ้ำและหยุดได้', async () => {
  const before = await readRequests();
  const { startPolling, stopPolling } = useLesson.getState();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
  const loadNotice = vi.spyOn(useLesson.getState(), 'loadNotice');
  const waitForRequests = () => Promise.all(loadNotice.mock.results.map(({ value }) => value));

  expect(() => startPolling(server.url, 100), 'เริ่ม polling ไม่ได้ ลองส่งฟังก์ชันให้ setInterval เรียกเมื่อถึงเวลา').not.toThrow();
  expect(loadNotice, 'ครั้งแรกควรรอให้ครบช่วงเวลา ลองดูว่าเรียก loadNotice ทันทีหรือเปล่า').not.toHaveBeenCalled();
  expect(() => vi.advanceTimersByTime(600), 'ตอนถามซ้ำเกิดข้อผิดพลาด ลองตรวจชื่อ loadNotice และค่าที่ส่งให้ฟังก์ชัน').not.toThrow();
  stopPolling();
  await waitForRequests();
  const stoppedAt = await readRequests();
  const requests = stoppedAt - before;
  console.log('polling ถามไป', requests, 'ครั้ง ใน 600 ms');
  expect(requests, 'server ควรถูกถามหลายครั้ง ลองตรวจว่าใช้ setInterval และเรียก loadNotice ด้วย URL ของ server').toBeGreaterThanOrEqual(4);

  vi.advanceTimersByTime(300);
  await waitForRequests();
  expect(await readRequests(), 'หยุดแล้ว server ยังถูกถาม ลองเก็บ timer ลง state เพื่อให้ stopPolling หยุดได้').toBe(stoppedAt);

  startPolling(server.url, 100);
  const response = await postNotice('วันนี้ห้องสมุดปิดเร็วขึ้น');
  const { version } = await response.json();
  await vi.waitFor(() => {
    expect(useLesson.getState().notice.version, 'ควรเห็น version ของประกาศใหม่ ลองตรวจว่าเรียก loadNotice ทุกครั้งที่ถึงเวลา').toBe(version);
  });
  stopPolling();
  await waitForRequests();
});
