// check ของบท 07 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 07
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { clearNotes, fetchNotes, sendNote } from './client.ts';
import Lesson07Module, { NoteStore } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
let store: NoteStore;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson07Module);
  store = server.app.get(NoteStore);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

async function lessonSocket(): Promise<Socket> {
  const socket = await connectTo(server.url, '/lesson07');
  opened.push(socket);
  return socket;
}

// emit ไม่รอคำตอบ: ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา (แล้วคืนว่าเป็นจริงไหม)
async function until(condition: () => boolean, timeoutMs = 1000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

it('ตัวอย่าง: clearNotes ส่ง note:clear แล้วโน้ตบน server หายหมด', async () => {
  const socket = await lessonSocket();
  console.log('ก่อน clearNotes ได้:', (await fetchNotes(server.url)).notes);
  console.log('clearNotes คืนค่า:', clearNotes(socket)); // emit ส่งแล้วไปต่อเลย ไม่มีคำตอบกลับมา
  await until(() => store.notes.length === 0);
  console.log('รอสักครู่แล้ว GET ได้:', (await fetchNotes(server.url)).notes);
  expect(store.notes).toEqual([]);
});

exercise(1, "gateway รับ 'note:send' แล้วเก็บโน้ต (และไม่พังเมื่อ body แปลก)", async () => {
  store.clear();
  const socket = await lessonSocket();
  const errors = collect(socket, 'exception'); // Nest ส่ง event 'exception' กลับมา ถ้า handler โยน error
  socket.emit('note:send', { text: 'ซื้อนม' });
  const stored = await until(() => store.notes.length > 0);
  expect(stored, "ส่ง 'note:send' พร้อม { text: 'ซื้อนม' } แล้ว server ควรเก็บโน้ตไว้ (ถ้าไม่มีอะไรเลย ดูว่าติด @SubscribeMessage('note:send') สะกดตรงไหม และเรียก this.store.add แล้ว)").toBe(true);
  expect(store.notes.map((n) => n.text), "โน้ตที่เก็บควรเป็นข้อความที่ส่งมา (ถ้าไม่เก็บ ดูว่าติด @MessageBody() หน้า body แล้ว และส่ง body ทั้งก้อนให้ store.add)").toEqual(['ซื้อนม']);

  socket.emit('note:send'); // ไม่มี body เลย
  socket.emit('note:send', { text: 42 });
  socket.emit('note:send', 'ไม่ใช่ object');
  socket.emit('note:send', { text: 'ล้างจาน' });
  await until(() => store.notes.length > 1);
  await sleep(100);
  console.log('ส่ง body 4 แบบ (รวมแบบเสีย 3 อัน) แล้ว notes ได้:', store.notes);
  expect(errors, 'body ที่ไม่มีหรือผิดชนิดต้องไม่ทำให้ handler พัง (ได้ event exception แปลว่า handler อ่าน body.text เองแล้วพัง: ส่ง body ให้ store.add ตรวจ)').toEqual([]);
  expect(store.notes.map((n) => n.text), 'ควรเก็บเฉพาะโน้ตที่ถูกต้อง และยังรับโน้ตต่อไปได้หลัง body เสีย').toEqual(['ซื้อนม', 'ล้างจาน']);
  expect(socket.connected, 'socket ควรยังต่ออยู่หลังส่ง body เสีย').toBe(true);
});

exercise(2, "gateway รับ 'note:typing' แล้วจำ socket id ของคนที่ส่ง", async () => {
  store.lastTyping = null;
  const alice = await lessonSocket();
  const bob = await lessonSocket();
  alice.emit('note:typing');
  const marked = await until(() => store.lastTyping !== null);
  expect(marked, "ส่ง 'note:typing' แล้ว server ควรจำไว้ว่าใครพิมพ์ (ถ้ายังเป็น null ดูว่าติด @SubscribeMessage('note:typing') และ @ConnectedSocket() หน้า client แล้ว)").toBe(true);
  expect(store.lastTyping, 'ควรจำ socket id ของคนที่ส่ง event มา (client.id) ไม่ใช่ค่าอื่น').toBe(alice.id);
  bob.emit('note:typing');
  await until(() => store.lastTyping === bob.id);
  expect(store.lastTyping, 'อีกคนส่งบ้าง ควรเปลี่ยนเป็น id ของคนนั้น (แต่ละ socket มี id ของตัวเอง)').toBe(bob.id);
});

exercise(3, "sendNote ส่ง 'note:send' พร้อม { text }", async () => {
  // server จิ๋วของ check เอง: จดทุก event ที่ได้รับ (จึงไม่ต้องรอข้อ 1)
  const http = createServer();
  const io = new Server(http);
  const received: { event: string; args: unknown[] }[] = [];
  io.of('/lesson07').on('connection', (s) => {
    s.onAny((event: string, ...args: unknown[]) => received.push({ event, args }));
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  try {
    const socket = await connectTo(`http://127.0.0.1:${(http.address() as AddressInfo).port}`, '/lesson07');
    opened.push(socket);
    sendNote(socket, 'โทรหาแม่');
    await until(() => received.length > 0);
    console.log('server ได้รับ:', JSON.stringify(received));
    expect(received.length, 'sendNote ควรส่ง event ออกไป 1 ครั้ง (ถ้าไม่ได้อะไรเลย ดูว่าเรียก socket.emit แล้ว)').toBe(1);
    expect(received[0].event, "ชื่อ event ควรเป็น 'note:send' ตรงทุกตัวอักษร ไม่อย่างนั้น gateway ไม่รู้จัก").toBe('note:send');
    expect(received[0].args, "ข้อมูลควรเป็น object { text } ตัวเดียว (ถ้าได้ข้อความเปล่าๆ store.add จะไม่เก็บ: ห่อด้วย { text })").toEqual([{ text: 'โทรหาแม่' }]);
  } finally {
    io.close();
  }
});
