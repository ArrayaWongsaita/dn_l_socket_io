// check ของบท 39 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson39Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson39Module);
});

afterEach(async () => {
  useLesson.getState().news?.disconnect();
  useLesson.getState().sports?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ช่อง news ตอบ who ว่า news', async () => {
  useLesson.getState().connectBoth(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().news?.connected, '\n→ client ควรต่อเข้า namespace /lesson39').toBe(true);
  }, { timeout: 4000 });

  const who = await useLesson.getState().who('news').catch(() => undefined);
  expect(who, '\n→ event who ที่ช่อง /lesson39 ควรได้คำตอบ news').toBe('news');
  console.log('who ที่ news ได้:', who);
});

exercise(1, 'ช่อง sports ใช้สายเดียวกับ news', async () => {
  useLesson.getState().connectBoth(server.url);
  const { news, sports } = useLesson.getState();
  expect(sports, '\n→ connectBoth() ควรสร้าง socket ช่อง sports ด้วย: เรียก io() กับ url เดิม แล้วเก็บผลลัพธ์ใน state sports')
    .toBeTruthy();

  await vi.waitFor(() => {
    expect(news?.connected, '\n→ ช่อง news ยังไม่ต่อติด').toBe(true);
    expect(sports?.connected, '\n→ ช่อง sports ยังไม่ต่อติด: ที่อยู่ต้องเป็น url เดิมต่อท้ายด้วย /lesson39/sports').toBe(true);
  }, { timeout: 4000 }).catch(() => {
    throw new Error('\n→ ช่อง sports ไม่ต่อติด: ตรวจที่อยู่ของ socket ตัวที่สองว่าลงท้ายด้วย /lesson39/sports');
  });

  const who = await useLesson.getState().who('sports').catch(() => undefined);
  expect(
    who,
    '\n→ event who ที่ช่อง /lesson39/sports ควรได้คำตอบ sports: ตรวจที่อยู่ของ socket ตัวที่สองว่าเป็น /lesson39/sports ไม่ใช่ /lesson39',
  ).toBe('sports');
  console.log('who ที่ sports ได้:', who);

  const same = news?.io === sports?.io;
  expect(same, '\n→ ทั้งสองช่องควรใช้สายเดียวกัน: สร้าง socket ทั้งคู่ด้วย io() จาก url เดียวกัน (news.io ต้องเป็นตัวเดียวกับ sports.io)')
    .toBe(true);
  console.log('ใช้สายเดียวกัน:', same);
});
