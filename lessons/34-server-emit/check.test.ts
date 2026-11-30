// check ของบท 34 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson34Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let peer: Awaited<ReturnType<typeof connectTo>>;

beforeEach(async () => {
  server = await startLesson(Lesson34Module);
  useLesson.getState().connect(server.url);
  peer = await connectTo(server.url, '/lesson34');
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client A ควรต่อเข้า namespace /lesson34').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  peer?.disconnect();
  await server?.close();
});

it('ตัวอย่าง: who นับ client ที่ต่ออยู่', async () => {
  const reply = useLesson.getState().who();
  await expect(reply, '\n→ who ควรตอบจำนวน client ที่ต่อใน namespace จาก server.sockets.size').resolves.toBe(2);
  console.log('who ได้:', await reply);
});

exercise(1, 'ส่ง shout ให้ทุกคนใน namespace', async () => {
  const { socket, shout } = useLesson.getState();
  const senderMessages = collect<string>(socket!, 'shout');
  const peerMessages = collect<string>(peer, 'shout');

  shout('hi');

  await vi.waitFor(() => {
    expect(senderMessages, '\n→ คนส่งควรได้รับข้อความเดิม ตรวจชื่อ event ให้ตรงกับ shout').toContain('hi');
    expect(peerMessages, '\n→ คนอื่นไม่ได้รับ: ใช้ this.server.emit ส่งข้อความเดิมให้ทุกคน').toContain('hi');
  }, { timeout: 4000 });
});
