// check ของบท 10 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 10
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Module, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { ADD_TIMEOUT_MS, addNote, likeNote, type WsError } from './client.ts';
import Lesson10Module, { LikeNoteDto, NoteStore } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let store: NoteStore;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson10Module);
  store = server.app.get(NoteStore);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

async function lessonSocket(url = server.url, namespace = '/lesson10'): Promise<Socket> {
  const socket = await connectTo(url, namespace);
  opened.push(socket);
  return socket;
}

// ส่ง event แบบรอ ack ไม่เกิน ms; ไม่มี ack มาเลยคืน NO_ACK (server ที่โยน error จะไม่ตอบ ack)
const NO_ACK = 'ไม่มี ack';
async function ackOf(socket: Socket, event: string, data: unknown, ms = 400): Promise<unknown> {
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
  const socket = await lessonSocket();
  const errors = collect<WsError>(socket, 'exception');
  console.log('likeNote(1) ได้ ack:', await likeNote(socket, 1));
  expect(await likeNote(socket, 999), 'id ถูกกฎแต่ไม่พบควรได้ ack ที่มี note เป็น null').toBeNull();
  const wrong = await likeNote(socket, 'abc').catch((error: Error) => `error: ${error.message}`);
  console.log("likeNote('abc') ได้:", wrong);
  console.log('event exception ได้:', JSON.stringify(errors[0]));
  expect(errors[0]?.message).toContain('id must be an integer number');
  expect(store.notes[0].likes).toBe(1);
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
    expect(errors[0]?.message).toBe('Internal server error');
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
  // ก่อนตอบทุกครั้ง ส่ง exception ของ event อื่น ('note:like') มาก่อนหนึ่งอัน: addNote ต้องไม่หยิบอันนั้น
  const http = createServer();
  const io = new Server(http);
  const received: unknown[] = [];
  io.of('/lesson10').on('connection', (s) => {
    s.on('note:add', (data: { text?: unknown }, ack?: (note: unknown) => void) => {
      received.push(data);
      if (data?.text === 'เงียบ') return;
      s.emit('exception', { status: 'error', message: 'id must be an integer number', cause: { pattern: 'note:like', data: { id: 'abc' } } });
      setTimeout(() => {
        if (data?.text === 'ซ้ำ') s.emit('exception', { status: 'error', message: 'มีโน้ตนี้แล้ว', cause: { pattern: 'note:add', data } });
        else if (typeof ack === 'function') ack({ id: 7, text: data?.text, likes: 0 });
      }, 50);
    });
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const TIMEOUT = 'หมดเวลา';
  const within = <T>(promise: Promise<T>) => Promise.race([promise, sleep(1500).then(() => TIMEOUT)]);
  try {
    const socket = await lessonSocket(`http://127.0.0.1:${(http.address() as AddressInfo).port}`);
    const ok = await within(addNote(socket, 'ซื้อนม'));
    expect(received, "addNote ควรส่ง 'note:add' พร้อม { text } 1 ครั้ง (ถ้าว่าง ดูชื่อ event ทุกตัวอักษร)").toEqual([{ text: 'ซื้อนม' }]);
    expect(ok, "ได้ ack แล้วควร resolve เป็น { ok: true, note } (ถ้าหมดเวลา ดูว่าส่ง callback เป็นตัวสุดท้ายของ emit แล้ว; ถ้าได้ ok: false แปลว่าหยิบ exception ของ event อื่น: ดู cause.pattern)").toEqual({ ok: true, note: { id: 7, text: 'ซื้อนม', likes: 0 } });
    expect(socket.listeners('exception').length, "ได้ ack แล้วควรเอาตัวฟัง 'exception' ออกด้วย socket.off (ไม่อย่างนั้นตัวฟังค้างเพิ่มขึ้นทุกครั้งที่เรียก)").toBe(0);

    const dup = await within(addNote(socket, 'ซ้ำ'));
    console.log("addNote ได้:", JSON.stringify(ok), '|', JSON.stringify(dup));
    expect(dup, "ได้ exception ของ 'note:add' ควร resolve เป็น { ok: false, message } (ถ้าได้ 'id must be...' แปลว่าหยิบ exception ของ event อื่น: ดู cause.pattern)").toEqual({ ok: false, message: 'มีโน้ตนี้แล้ว' });
    expect(socket.listeners('exception').length, "ได้ exception แล้วก็ควรเอาตัวฟัง 'exception' ออกเหมือนกัน").toBe(0);

    const silent = await Promise.race([addNote(socket, 'เงียบ'), sleep(ADD_TIMEOUT_MS + 500).then(() => TIMEOUT)]);
    expect(silent, 'ถ้าไม่ได้ทั้ง ack และ exception ให้คืน ok: false เมื่อหมดเวลารอ').toMatchObject({ ok: false });
    expect(socket.listeners('exception').length, 'หมดเวลาก็ต้องถอดตัวฟัง exception').toBe(0);
  } finally {
    io.close();
  }
});
