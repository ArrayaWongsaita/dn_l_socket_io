// check ของบท 38 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson38Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const peers: Awaited<ReturnType<typeof connectTo>>[] = [];

beforeEach(async () => {
  server = await startLesson(Lesson38Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson38').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  for (const peer of peers.splice(0)) peer.disconnect();
  await server?.close();
});

it('ตัวอย่าง: hello ส่งกลับหาคนถามด้วย id ของตัวเอง', async () => {
  const { socket, hello, myId } = useLesson.getState();
  const greetings = collect<string>(socket!, 'hello');

  hello();
  await vi.waitFor(() => {
    expect(greetings, '\n→ ผู้ถามควรได้รับ hello ที่ขึ้นต้นด้วย สวัสดี ตามด้วย id ของตัวเอง').toEqual([`สวัสดี ${myId}`]);
  }, { timeout: 4000 });

  console.log('hello ได้:', greetings[0]);
});

exercise(1, 'ส่ง dm หาเพื่อนคนเดียวด้วย id', async () => {
  const { dm, myId } = useLesson.getState();
  const friend = await connectTo(server.url, '/lesson38');
  peers.push(friend);
  const stranger = await connectTo(server.url, '/lesson38');
  peers.push(stranger);

  const friendInbox = collect<{ from: string; text: string }>(friend, 'dm');
  const strangerInbox = collect<{ from: string; text: string }>(stranger, 'dm');
  const senderInbox = collect<{ from: string; text: string }>(useLesson.getState().socket!, 'dm');

  dm(friend.id!, 'hi');

  await vi.waitFor(() => {
    expect(friendInbox, '\n→ เพื่อนที่มี id ตรงกับ body.to ควรได้รับ dm เป็น { from: id ของผู้ส่ง, text: hi } ตรวจชื่อ event และ to(body.to)')
      .toEqual([{ from: myId, text: 'hi' }]);
  }, { timeout: 4000 });

  await sleep(1200);
  expect(strangerInbox, '\n→ คนอื่นที่ไม่ใช่เป้าหมายไม่ควรได้รับ dm ใช้ to(id) เฉพาะตัว ไม่ใช่ server.emit').toHaveLength(0);
  expect(senderInbox, '\n→ คนส่งไม่ควรได้รับ dm ของตัวเอง ส่งไปที่ id ของเพื่อนเท่านั้น').toHaveLength(0);
});
