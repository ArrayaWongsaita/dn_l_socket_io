// check ของบท 01 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 01
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson01Module, { NoticeBoard } from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson01Module);
});
beforeEach(() => {
  const board = server.app.get(NoticeBoard);
  board.notice = { text: 'ยังไม่มีประกาศ', version: 0 };
  board.requests = 0;
});
afterEach(() => {
  useLesson.getState().stopPolling(); // กัน timer ของ test ก่อนหน้าค้างมาถาม server
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
});
afterAll(() => server.close());

// ตั้งประกาศบน server ตรงๆ โดยไม่ผ่านโค้ดของผู้เรียน
const setNotice = (text: string, version: number) => (server.app.get(NoticeBoard).notice = { text, version });

it('ตัวอย่าง: loadStats ขอสถิติจาก server แล้ว store เก็บไว้ใน stats', async () => {
  await fetch(`${server.url}/lesson01/notice`); // ให้มี GET ไปแล้ว 1 ครั้ง
  await useLesson.getState().loadStats(server.url);
  const stats = useLesson.getState().stats;
  console.log('loadStats ได้:', stats);
  expect(stats).toEqual({ requests: 1, changes: 0 });
});

exercise(1, 'load เก็บประกาศล่าสุดลง state notice', async () => {
  setNotice('พรุ่งนี้หยุด', 4);
  await useLesson.getState().load(server.url);
  expect(
    useLesson.getState().notice,
    'load ควรเก็บ { text, version } ของประกาศบน server ลง state notice (ถ้าได้ null ดูว่า fetch แล้ว set({ notice }) หรือยัง; ถ้า text ว่าง ดู path /lesson01/notice)',
  ).toEqual({ text: 'พรุ่งนี้หยุด', version: 4 });
});

exercise(2, 'post เขียนประกาศใหม่ แล้วเก็บคำตอบของ server', async () => {
  const reply = await useLesson.getState().post(server.url, 'ประชุม 10 โมง');
  expect(
    reply,
    'post ควรคืนค่าที่ server ตอบกลับมา (ถ้าได้ "(ว่าง)" แปลว่า server อ่าน body ไม่ออก: บอก Content-Type หรือยัง?)',
  ).toEqual({ text: 'ประชุม 10 โมง', version: 1 });
  expect(useLesson.getState().notice, 'post ควรเก็บประกาศใหม่ลง state notice ด้วย').toEqual({
    text: 'ประชุม 10 โมง',
    version: 1,
  });
  expect(server.app.get(NoticeBoard).notice.text, 'ประกาศบน server ควรเปลี่ยนเป็นข้อความที่ส่งไป').toBe(
    'ประชุม 10 โมง',
  );
});

exercise(3, 'startPolling ถามซ้ำ นับ asked/changed และหยุดได้', async () => {
  const ticks: { text: string; version: number; changed: number }[] = [];
  let lastAsked = 0;
  const unsubscribe = useLesson.subscribe((state) => {
    if (state.asked === lastAsked) return;
    lastAsked = state.asked;
    ticks.push({ text: state.notice?.text ?? '', version: state.notice?.version ?? -1, changed: state.changed });
  });
  try {
    useLesson.getState().startPolling(server.url, 50);
    await sleep(230);
    setNotice('มีของใหม่', 1);
    await sleep(230);
    useLesson.getState().stopPolling();
    await sleep(20); // คำถามที่ส่งไปก่อน stop() อาจยังตอบกลับมาได้
    const askedAtStop = server.app.get(NoticeBoard).requests;
    await sleep(200);

    expect(
      ticks.length,
      'ถามทุก 50 ms เป็นเวลาราว 460 ms ควรถามอย่างน้อย 6 ครั้ง (ใน startPolling ได้ setInterval แล้วเก็บ timer ลง state หรือยัง?)',
    ).toBeGreaterThanOrEqual(6);
    expect(ticks[0]?.text, 'ครั้งแรกควรได้ประกาศบน server (ถ้าได้ "" แปลว่า callback ยังไม่ได้ fetch แล้ว set notice)').toBe(
      'ยังไม่มีประกาศ',
    );
    expect(ticks[0]?.changed, 'คำตอบครั้งแรกนับเป็นของใหม่เสมอ: state changed ควรเป็น 1').toBe(1);
    expect(
      ticks[ticks.length - 1]?.changed,
      'changed ควรเพิ่มแค่ 2 ครั้ง: ครั้งแรก และตอนประกาศเปลี่ยน (เทียบ version ใหม่กับ get().notice)',
    ).toBe(2);
    const fresh = ticks.filter((tick) => tick.changed === 2);
    expect(fresh[0]?.text, 'ตอน changed ขึ้นเป็น 2 ควรได้ประกาศใหม่ "มีของใหม่"').toBe('มีของใหม่');
    expect(
      server.app.get(NoticeBoard).requests,
      'หลังเรียก stopPolling() ไม่ควรถาม server อีก (clearInterval timer ที่เก็บไว้ใน state หรือยัง?)',
    ).toBe(askedAtStop);
  } finally {
    unsubscribe();
  }
});
