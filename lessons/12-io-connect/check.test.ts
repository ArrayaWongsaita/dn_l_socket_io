// check ของบท 12 (ไม่ต้องแก้ไฟล์นี้)
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson12Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeAll(async () => {
  server = await startLesson(Lesson12Module);
});
afterEach(() => {
  useLesson.getState().socket?.close();
  useLesson.setState(useLesson.getInitialState(), true);
});
afterAll(() => server.close());

it('ตัวอย่าง: ถาม hello ผ่าน socket ที่ต่อแล้ว', async () => {
  const socket = useLesson.getState().openExample(`${server.url}/lesson12`);
  useLesson.setState({ socket });
  await waitFor(socket, 'connect', 2000);
  socket.timeout(2000);
  await useLesson.getState().ask('hello').catch(() => undefined);
  const { reply } = useLesson.getState();
  console.log('ask ได้:', reply);
  expect(reply, '\n→ ถาม hello แล้วควรได้คำทักทายจาก gateway บท 12')
    .toBe('สวัสดีจาก server บท 12');
});

exercise(1, 'ต่อเข้า namespace lesson12', async () => {
  useLesson.getState().connect(server.url);
  const { socket, ask } = useLesson.getState();
  expect(socket, '\n→ connect ควรสร้าง socket แล้วเก็บไว้ใน state').not.toBeNull();

  const result = await Promise.race([
    new Promise<string>((resolve) => socket!.once('connect', () => resolve('ต่อติด'))),
    new Promise<string>((resolve) => socket!.once('connect_error', (error) => resolve(error.message))),
    sleep(2000).then(() => 'ไม่ต่อภายใน 2 วินาที'),
  ]);
  const namespace = (socket as unknown as { nsp: string }).nsp;
  expect(namespace, "\n→ ควรต่อเข้า /lesson12 ถ้าได้ '/' แปลว่าลืมต่อชื่อ namespace ถ้าได้ Invalid namespace ให้ดูการสะกด")
    .toBe('/lesson12');
  expect(result, '\n→ socket ควรเริ่มต่อเอง ลองดูว่าไม่ได้ปิด autoConnect ไว้')
    .toBe('ต่อติด');

  socket!.timeout(2000);
  await ask('hello').catch(() => undefined);
  expect(useLesson.getState().reply, '\n→ ถาม hello แล้วควรได้คำทักทายจาก gateway บท 12')
    .toBe('สวัสดีจาก server บท 12');

  socket!.timeout(2000);
  await ask('ping').catch(() => undefined);
  expect(useLesson.getState().reply, '\n→ ส่ง ping แล้วควรได้ pong จาก gateway บท 12').toBe('pong');
});
