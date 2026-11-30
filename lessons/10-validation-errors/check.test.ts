// check ของบท 10 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 10
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Module, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson, waitFor } from '../../kit/check.ts';
import { ADD_TIMEOUT_MS, useLesson, type WsError } from './client.ts';
import Lesson10Module, { LikeNoteDto, NoteStore } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
const initialState = useLesson.getState();
let server: Awaited<ReturnType<typeof startLesson>>;
let store: NoteStore;
let stop: (() => void) | undefined;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson10Module);
  store = server.app.get(NoteStore);
});
afterEach(() => {
  stop?.();
  stop = undefined;
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.getState().socket?.close();
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
});
afterAll(() => server.close());

async function lessonSocket(url = server.url, namespace = '/lesson10'): Promise<Socket> {
  const socket = await connectTo(url, namespace);
  opened.push(socket);
  return socket;
}

// ส่ง event แบบรอ ack ไม่เกิน ms; ไม่มี ack มาเลยคืน NO_ACK (server ที่โยน error จะไม่ตอบ ack)
const NO_ACK = 'ไม่มี ack';
async function ackOf(socket: Socket, event: string, data: unknown, ms = 1000): Promise<unknown> {
  try {
    return await socket.timeout(ms).emitWithAck(event, data);
  } catch {
    return NO_ACK;
  }
}

// รอจน condition เป็นจริง หรือครบเวลา (แล้วคืนว่าเป็นจริงไหม)
async function until(condition: () => boolean, timeoutMs = 1000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

it('ตัวอย่าง: likeNote ได้ ack เมื่อ id ถูกกฎ และได้แค่ exception เมื่อ id ผิดกฎ', async () => {
  store.reset();
  const { start, connect, loadNotes, likeNote } = useLesson.getState();
  stop = start(server.url);
  const socket = useLesson.getState().socket;
  expect(socket, 'start ควรเก็บ socket ไว้ใน store ก่อนเรียก connect').not.toBeNull();
  const connected = waitFor(socket!, 'connect', 2000);
  connect();
  await connected;
  await loadNotes();
  expect(useLesson.getState().notes[0]?.id, 'โหลดแล้วควรเห็นโน้ตแรก (ดู event note:list)').toBe(1);
  const liked = await likeNote(1);
  console.log('likeNote(1) ได้ ack:', liked);
  expect(liked, 'ถูกใจ id 1 แล้วควรอ่าน note จาก ack และเห็น likes เพิ่มขึ้น').toMatchObject({ id: 1, likes: 1 });
  expect(await likeNote(999), 'id ถูกกฎแต่ไม่พบควรได้ ack ที่มี note เป็น null').toBeNull();
  const wrong = await likeNote('abc').catch((error: Error) => `error: ${error.message}`);
  const { lastError } = useLesson.getState();
  console.log("likeNote('abc') ได้:", wrong);
  console.log('event exception ได้:', JSON.stringify(lastError));
  expect(wrong, "id ผิดกฎจะไม่มี ack ให้ดูว่าตั้งเวลารอด้วย timeout แล้วหรือยัง").toMatch(/timed out/);
  expect(lastError, "ถ้า lastError ว่าง ให้ดูว่า start ฟัง event 'exception' ก่อน connect หรือยัง").toMatchObject({
    message: expect.stringContaining('id must be an integer number'),
    cause: { pattern: 'note:like', data: { id: 'abc' } },
  });
  expect(store.notes[0].likes, 'server ควรเพิ่ม likes เฉพาะ id ที่มีโน้ตจริง').toBe(1);
});

// gateway ที่ใช้ ValidationPipe แบบไม่มี exceptionFactory (ไว้ดูว่า client ได้อะไร ไม่ใช่โจทย์)
@WebSocketGateway({ namespace: 'lesson10-plain' })
@UsePipes(new ValidationPipe())
class PlainPipeGateway {
  @SubscribeMessage('note:like')
  likeNote(@MessageBody() body: LikeNoteDto): number {
    return body.id;
  }
}
@Module({ providers: [PlainPipeGateway] })
class PlainPipeModule {}

it('ให้ดู: ValidationPipe ที่ไม่มี exceptionFactory บอก client แค่ Internal server error', async () => {
  const plain = await startLesson(PlainPipeModule);
  try {
    const socket = await lessonSocket(plain.url, '/lesson10-plain');
    const errors = collect<WsError>(socket, 'exception');
    await ackOf(socket, 'note:like', { id: 'abc' });
    await until(() => errors.length > 0);
    console.log('ไม่มี exceptionFactory ได้:', JSON.stringify(errors[0]));
    expect(errors[0]?.message, 'pipe แบบปกติควรส่งข้อความกลาง (ดูว่าเผลอใส่ exceptionFactory หรือยัง)').toBe('Internal server error');
  } finally {
    await plain.close();
  }
});

exercise(1, 'CreateNoteDto ตรวจ text: เป็น string, ไม่ว่าง, ยาวไม่เกิน 100', async () => {
  store.reset();
  const socket = await lessonSocket();
  const errors = collect<WsError>(socket, 'exception');
  const good = await ackOf(socket, 'note:add', { text: 'ซื้อนม' });
  expect(good, "ส่ง { text: 'ซื้อนม' } ควรผ่านและได้ ack เป็นโน้ตใหม่ (ถ้าได้ exception ดูว่ากฎไม่เข้มเกินไป)").toMatchObject({ text: 'ซื้อนม' });

  const bodies: [string, unknown][] = [
    ["{ text: '' }", { text: '' }],
    ['{ text: 42 }', { text: 42 }],
    ['{} (ไม่มี text)', {}],
    ['text ยาว 101 ตัว', { text: 'ก'.repeat(101) }],
  ];
  const messages: string[] = [];
  for (const [label, body] of bodies) {
    const before = errors.length;
    const reply = await ackOf(socket, 'note:add', body);
    expect(reply, `ส่ง ${label} ควรถูก ValidationPipe ปฏิเสธ จึงไม่ได้ ack (ถ้าได้ ack แปลว่ายังไม่มี decorator ของกฎนี้ที่ field text)`).toBe(NO_ACK);
    await until(() => errors.length > before);
    expect(errors.length, `ส่ง ${label} แล้วควรได้ event 'exception' กลับมา 1 ครั้ง`).toBe(before + 1);
    expect(errors[before].message, `ข้อความ error ของ ${label} ควรพูดถึง field text`).toContain('text');
    messages.push(`${label} → ${errors[before].message}`);
  }
  console.log('ส่งผิดกฎ 4 แบบ ได้:\n' + messages.join('\n'));

  const longest = await ackOf(socket, 'note:add', { text: 'ข'.repeat(100) });
  expect(longest, 'text ยาว 100 ตัวพอดีควรผ่าน (ถ้าไม่ผ่าน ดูตัวเลขของกฎความยาว)').toMatchObject({ text: 'ข'.repeat(100) });
  expect(store.notes.length, 'server ควรเก็บเฉพาะโน้ตที่ถูกกฎ (โน้ตแรก + 2 อันที่ผ่าน)').toBe(3);
  expect(socket.connected, 'socket ควรยังต่ออยู่หลังส่งข้อมูลผิด').toBe(true);
});

exercise(2, "ส่งโน้ตซ้ำแล้วได้ exception 'มีโน้ตนี้แล้ว' และไม่ถูกเก็บ", async () => {
  store.reset();
  const socket = await lessonSocket();
  const errors = collect<WsError>(socket, 'exception');
  const first = await ackOf(socket, 'note:add', { text: 'โทรหาแม่' });
  expect(first, 'โน้ตใหม่ที่ยังไม่ซ้ำควรได้ ack ตามปกติ (ถ้าได้ exception ดูว่าเทียบกับโน้ตที่มีอยู่ถูกตัวไหม)').toMatchObject({ text: 'โทรหาแม่' });
  const again = await ackOf(socket, 'note:add', { text: 'โทรหาแม่' });
  await until(() => errors.length > 0);
  console.log('ส่งซ้ำได้ ack:', again, '| ได้ exception:', JSON.stringify(errors[0]));
  expect(again, 'ส่งโน้ตซ้ำไม่ควรได้ ack (ถ้าได้ ack แปลว่า assertNew ไม่ได้หยุด addNote: ต้อง throw ไม่ใช่ return)').toBe(NO_ACK);
  expect(errors[0]?.message, "ควรได้ exception ข้อความ 'มีโน้ตนี้แล้ว' (ถ้าได้ 'Internal server error' แปลว่าโยน Error ธรรมดา: gateway ส่งข้อความให้ client เฉพาะ WsException)").toBe('มีโน้ตนี้แล้ว');
  expect(store.notes.filter((note) => note.text === 'โทรหาแม่').length, 'โน้ตซ้ำต้องไม่ถูกเก็บเพิ่ม').toBe(1);
  const other = await ackOf(socket, 'note:add', { text: 'ล้างจาน' });
  expect(other, 'โน้ตอื่นที่ไม่ซ้ำควรยังเพิ่มได้ตามปกติ').toMatchObject({ text: 'ล้างจาน' });
});

exercise(3, 'addNote คืนผลจาก ack หรือจาก exception ของ note:add', async () => {
  // server จิ๋วของ check เอง (จึงไม่ต้องรอข้อ 1–2): 'ซ้ำ' ได้ exception, อย่างอื่นได้ ack
  // ก่อนตอบทุกครั้งส่ง exception ของ note:like และของ note:add ที่ข้อมูลไม่ตรงมาก่อน
  // addNote ต้องหยิบเฉพาะ exception ของ note:add ที่ cause.data ตรงกับข้อความที่ส่งไป
  const http = createServer();
  const io = new Server(http);
  const received: unknown[] = [];
  let notes = [{ id: 1, text: 'โน้ตแรก', likes: 0 }];
  io.of('/lesson10').on('connection', (s) => {
    s.on('note:list', (ack: (list: typeof notes) => void) => ack(notes));
    s.on('note:add', (data: { text?: unknown }, ack?: (note: unknown) => void) => {
      received.push(data);
      if (data?.text === 'เงียบ') return;
      s.emit('exception', { status: 'error', message: 'id must be an integer number', cause: { pattern: 'note:like', data: { id: 'abc' } } });
      s.emit('exception', { status: 'error', message: 'text must be a string', cause: { pattern: 'note:add', data: { text: 42 } } });
      if (data?.text === 'ซ้ำ') {
        s.emit('exception', { status: 'error', message: 'มีโน้ตนี้แล้ว', cause: { pattern: 'note:add', data } });
      } else if (typeof ack === 'function') {
        const note = { id: 7, text: String(data?.text), likes: 0 };
        notes = [...notes, note];
        ack(note);
      }
    });
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const TIMEOUT = 'หมดเวลา';
  const within = async <T>(promise: Promise<T>) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const deadline = new Promise<string>((resolve) => {
        timer = setTimeout(() => resolve(TIMEOUT), ADD_TIMEOUT_MS + 1000);
      });
      return await Promise.race([promise, deadline]);
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    const socket = await lessonSocket(`http://127.0.0.1:${(http.address() as AddressInfo).port}`);
    useLesson.setState({ socket });
    const keepListening = (_error: WsError) => {};
    socket.on('exception', keepListening);
    const { addNote, loadNotes, setText } = useLesson.getState();
    setText('ซื้อนม');
    const ok = await within(addNote('ซื้อนม'));
    expect(received, "addNote ควรส่ง 'note:add' พร้อม { text } 1 ครั้ง (ถ้าว่าง ดูชื่อ event ทุกตัวอักษร)").toEqual([{ text: 'ซื้อนม' }]);
    expect(ok, "ส่ง 'note:add' แล้วควรได้ { ok: true, note } จาก emitWithAck (ถ้าหยิบ exception ผิดตัว ให้ดู cause.pattern และ cause.data)").toEqual({ ok: true, note: { id: 7, text: 'ซื้อนม', likes: 0 } });
    expect(socket.listeners('exception'), "ได้ ack แล้วให้ socket.off ถอดเฉพาะตัวฟังของ addNote และเก็บตัวฟังเดิมไว้").toEqual([keepListening]);
    expect(useLesson.getState().text, 'เพิ่มสำเร็จแล้วควรล้างช่องเขียนโน้ต').toBe('');
    await loadNotes();
    expect(useLesson.getState().notes, 'เรียก note:list หลังเพิ่มแล้วควรเห็นโน้ตที่ได้จาก ack').toContainEqual({ id: 7, text: 'ซื้อนม', likes: 0 });

    const dup = await within(addNote('ซ้ำ'));
    console.log("addNote ได้:", JSON.stringify(ok), '|', JSON.stringify(dup));
    expect(dup, "ได้ exception ของ 'note:add' ควร resolve เป็น { ok: false, message } (ถ้าได้ 'id must be...' แปลว่าหยิบ exception ของ event อื่น: ดู cause.pattern)").toEqual({ ok: false, message: 'มีโน้ตนี้แล้ว' });
    expect(socket.listeners('exception'), "ได้ exception แล้วให้ถอดเฉพาะตัวฟังของ addNote (ดู handler ที่ส่งให้ off)").toEqual([keepListening]);

    const silent = await within(addNote('เงียบ'));
    expect(silent, 'ถ้าไม่ได้ทั้ง ack และ exception ให้คืน error เมื่อหมดเวลารอ (ดู timeout ก่อน emitWithAck)').toMatchObject({
      ok: false,
      message: expect.stringMatching(/timed out/),
    });
    expect(socket.listeners('exception'), 'หมดเวลาก็ต้องถอดเฉพาะตัวฟังของ addNote (ดู finally)').toEqual([keepListening]);
  } finally {
    await io.close();
  }
});
