// check ของบท 01 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 01
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { exercises, sleep, startLesson } from '../../kit/check.js';
import { fetchNotice, fetchStats, postNotice, startPolling } from './client.js';
import Lesson01Module, { NoticeBoard, type Notice } from './server.js';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson01Module);
});
afterAll(() => server.close());
beforeEach(() => {
  const board = server.app.get(NoticeBoard);
  board.notice = { text: 'ยังไม่มีประกาศ', version: 0 };
  board.requests = 0;
});

// ตั้งประกาศบน server ตรงๆ โดยไม่ผ่านโค้ดของผู้เรียน
const setNotice = (text: string, version: number) => (server.app.get(NoticeBoard).notice = { text, version });

it('ตัวอย่าง: fetchStats ขอสถิติจาก server', async () => {
  await fetch(`${server.url}/lesson01/notice`);
  const stats = await fetchStats(server.url);
  console.log('fetchStats ได้:', stats);
  expect(stats).toEqual({ requests: 1, changes: 0 });
});

exercise(1, 'fetchNotice ได้ประกาศล่าสุด', async () => {
  setNotice('พรุ่งนี้หยุด', 4);
  const notice = await fetchNotice(server.url);
  expect(notice, 'fetchNotice ควรคืน { text, version } ของประกาศบน server').toEqual({ text: 'พรุ่งนี้หยุด', version: 4 });
});

exercise(2, 'postNotice เขียนประกาศใหม่ แล้วคืนคำตอบของ server', async () => {
  const reply = await postNotice(server.url, 'ประชุม 10 โมง');
  expect(reply, 'postNotice ควรคืนค่าที่ server ตอบกลับมา (ถ้าได้ "(ว่าง)" แปลว่า server อ่าน body ไม่ออก: บอก Content-Type หรือยัง?)').toEqual({ text: 'ประชุม 10 โมง', version: 1 });
  expect(server.app.get(NoticeBoard).notice.text, 'ประกาศบน server ควรเปลี่ยนเป็นข้อความที่ส่งไป').toBe('ประชุม 10 โมง');
});

exercise(3, 'startPolling ถามซ้ำ บอกได้ว่าเปลี่ยนไหม และหยุดได้', async () => {
  const ticks: { notice: Notice; changed: boolean }[] = [];
  const stop = startPolling(server.url, 50, (notice, changed) => ticks.push({ notice, changed }));
  await sleep(230);
  setNotice('มีของใหม่', 1);
  await sleep(230);
  stop();
  await sleep(20); // คำถามที่ส่งไปก่อน stop() อาจยังตอบกลับมาได้
  const askedAtStop = server.app.get(NoticeBoard).requests;
  await sleep(200);

  expect(ticks.length, 'ถามทุก 50 ms เป็นเวลาราว 460 ms ควรถามอย่างน้อย 6 ครั้ง').toBeGreaterThanOrEqual(6);
  expect(ticks[0]?.changed, 'คำตอบครั้งแรกควรนับว่า changed = true').toBe(true);
  const changedAt = ticks.map((t, i) => (t.changed ? i : -1)).filter((i) => i >= 0);
  expect(changedAt.length, 'changed ควรเป็น true แค่ 2 ครั้ง: ครั้งแรก และตอนประกาศเปลี่ยน').toBe(2);
  expect(ticks[changedAt[1]!]?.notice.text, 'ครั้งที่ changed = true ครั้งที่สอง ควรได้ประกาศใหม่').toBe('มีของใหม่');
  expect(server.app.get(NoticeBoard).requests, 'หลังเรียก stop() ไม่ควรถาม server อีก').toBe(askedAtStop);
});
