// check ของบท 04 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 04
import { readFileSync } from 'node:fs';
import { io, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson04Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson04Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.getState().socket?.close();
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
});
afterAll(() => server.close());

// socket ของ check เอง: ต่อเข้า /lesson04 แบบปกติ (polling ก่อน แล้ว upgrade) และไม่ reconnect
function lessonSocket(): Socket {
  const socket = io(`${server.url}/lesson04`, { forceNew: true, reconnection: false });
  opened.push(socket);
  return socket;
}

// ส่ง event แล้วรอคำตอบไม่เกิน 1 วินาที; ไม่มีคำตอบได้ '(ไม่มีคำตอบ)'
const ask = (socket: Socket, event: string) => socket.timeout(1000).emitWithAck(event).catch(() => '(ไม่มีคำตอบ)');

// ตัวอย่างนี้ไม่ต้องรอข้อไหน: ใส่ socket ที่ check ต่อเองลง store แล้วเรียก action ask
it('ตัวอย่าง: action ask ส่ง event hello แล้ว store เก็บคำตอบไว้ใน reply', async () => {
  const socket = lessonSocket();
  await waitFor(socket, 'connect', 2000);
  useLesson.setState({ socket });
  await useLesson.getState().ask('hello');
  console.log('ask ได้:', useLesson.getState().reply);
  expect(useLesson.getState().reply).toBe('สวัสดีจาก server บท 04');
});

// ตัวอย่างถัดไปใช้ action connect ทั้งก้อน จึงรอให้ทำข้อ 2 และ 3 ก่อน
const clientSource = readFileSync(new URL('./client.ts', import.meta.url), 'utf8');
const pending = (n: number) => new RegExp(`^\\s*todo\\(\\s*${n}\\s*\\)`, 'm').test(clientSource);
const answered = !pending(2) && !pending(3);

it.skipIf(!answered)(`ตัวอย่าง: store ต่อ server แล้ว transport เปลี่ยนจาก polling เป็น websocket${answered ? '' : ' (รอข้อ 2 และ 3)'}`, async () => {
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => expect(useLesson.getState().transports).toHaveLength(2), { timeout: 3000 });
  const [first, second] = useLesson.getState().transports;
  console.log('ต่อครั้งแรกด้วย:', first);
  console.log('แล้ว upgrade เป็น:', second);
  expect(first).toBe('polling');
  expect(second).toBe('websocket');
});

exercise(1, "gateway ตอบ event 'ping' ด้วย 'pong'", async () => {
  const socket = lessonSocket();
  await waitFor(socket, 'connect', 2000);
  const reply = await ask(socket, 'ping');
  expect(reply, "ส่ง 'ping' แล้วควรได้ 'pong' กลับมา (ถ้าได้ '(ไม่มีคำตอบ)' ดูว่าติด @SubscribeMessage แล้ว และชื่อ event สะกดว่า ping ตรงกันไหม)").toBe('pong');
});

exercise(2, 'connect สร้าง socket ที่ต่อเข้า namespace lesson04', async () => {
  useLesson.getState().connect(server.url);
  const socket = useLesson.getState().socket;
  expect(socket, 'connect ควรเก็บ socket ไว้ใน state ด้วย set({ socket })').not.toBeNull();
  const result = await Promise.race([
    new Promise<string>((resolve) => socket!.once('connect', () => resolve('ต่อติด'))),
    new Promise<string>((resolve) => socket!.once('connect_error', (error) => resolve(`connect_error: ${error.message}`))),
    sleep(2000).then(() => '(ไม่ต่อเลยภายใน 2 วินาที)'),
  ]);
  const namespace = (socket as unknown as { nsp: string }).nsp; // ชื่อ namespace ที่ socket นี้ต่ออยู่
  expect(namespace, 'socket ควรต่อเข้า namespace /lesson04 (ถ้าได้ "/" แปลว่าลืมต่อชื่อ namespace ท้าย url ถ้าได้ชื่ออื่น ดูการสะกด)').toBe('/lesson04');
  expect(result, 'socket ควรต่อติดเอง (ถ้าได้ "Invalid namespace" ชื่อ namespace สะกดผิด; ถ้าไม่ต่อเลย ดูว่าไม่ได้ปิด autoConnect ไว้)').toBe('ต่อติด');
  await useLesson.getState().ask('hello');
  expect(useLesson.getState().reply, 'ต่อแล้วควรคุยกับ gateway บท 04 ได้').toBe('สวัสดีจาก server บท 04');
});

exercise(3, 'connect เก็บ socket.id ลง state หลังต่อติด', async () => {
  expect(pending(2), 'ข้อ 3 ต้องมี socket จากข้อ 2 ทำข้อ 2 ให้เสร็จก่อน (ลบ todo(2))').toBe(false);
  useLesson.getState().connect(server.url);
  await vi
    .waitFor(() => {
      if (!useLesson.getState().id) throw new Error('id ยังว่าง');
    }, { timeout: 2000 })
    .catch(() => undefined);
  const { id, socket } = useLesson.getState();
  expect(socket?.connected, 'ต่อไม่ติด ดูข้อ 2 ก่อน').toBe(true);
  expect(id, "state id ควรเท่ากับ socket.id หลังต่อติด (ถ้าว่างอยู่ ดูชื่อ event: ฝั่ง client ใช้ 'connect' และ id มีค่าหลังต่อติดเท่านั้น)").toBe(socket!.id);
});
