// check ของบท 35 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson35Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let peer: Awaited<ReturnType<typeof connectTo>>;

beforeEach(async () => {
  server = await startLesson(Lesson35Module);
  useLesson.getState().connect(server.url);
  peer = await connectTo(server.url, '/lesson35');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client A ควรต่อเข้า namespace /lesson35').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  peer?.disconnect();
  await server?.close();
});

it('ตัวอย่าง: shout ถึงทุกคนและแจ้งเตือนคนอื่น', async () => {
  const { socket, shout } = useLesson.getState();
  const senderMessages = collect<string>(socket!, 'shout');
  const peerMessages = collect<string>(peer, 'shout');
  const senderNotices = collect(socket!, 'shout:notice');
  const peerNotices = collect(peer, 'shout:notice');

  shout('hi');

  await vi.waitFor(() => {
    expect(senderMessages, '\n→ คนส่งควรได้รับ shout พร้อมข้อความเดิมจาก server.emit').toContain('hi');
    expect(peerMessages, '\n→ คนอื่นควรได้รับ shout พร้อมข้อความเดิมจาก server.emit').toContain('hi');
    expect(peerNotices, '\n→ คนอื่นควรได้รับ shout:notice จากตัวอย่าง').toHaveLength(1);
  }, { timeout: 4000 });
  expect(senderNotices, '\n→ ตัวอย่างควรส่ง shout:notice ให้คนอื่นเท่านั้น').toHaveLength(0);

  console.log('shout ถึงกี่คน:', [senderMessages, peerMessages].filter((messages) => messages.length > 0).length);
  console.log('shout:notice ถึงกี่คน:', peerNotices.length);
});

exercise(1, 'ส่ง shout ให้ทุกคนยกเว้นคนส่ง', async () => {
  const { socket, shoutOthers } = useLesson.getState();
  const senderMessages = collect<string>(socket!, 'shout');
  const peerMessages = collect<string>(peer, 'shout');

  shoutOthers('hi');

  await vi.waitFor(() => {
    expect(peerMessages, '\n→ คนอื่นควรได้รับข้อความ hi ตรวจชื่อ event shout และดูว่าส่งถึงใคร').toContain('hi');
  }, { timeout: 4000 });

  await sleep(1200);
  expect(senderMessages, '\n→ คนส่งได้รับ shout ด้วย ตรวจว่าส่งออกจากสายของคนส่งด้วย broadcast').toHaveLength(0);
});
