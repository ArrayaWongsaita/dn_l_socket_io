// check ของบท 11 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 11
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { listenEcho, listenShouts, sendShout, type ShoutKind } from './client.ts';
import Lesson11Module, { type Shout } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson11Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// เปิดสามแท็บ A, B, C เข้า /lesson11 (ทุกแท็บอยู่ namespace เดียวกัน)
async function threeTabs(url = server.url) {
  const tabs = { A: await connectTo(url, '/lesson11'), B: await connectTo(url, '/lesson11'), C: await connectTo(url, '/lesson11') };
  opened.push(tabs.A, tabs.B, tabs.C);
  return tabs;
}

type Tabs = Awaited<ReturnType<typeof threeTabs>>;

// เก็บว่าแต่ละแท็บได้ event ชื่อนี้อะไรบ้าง
function inboxes(tabs: Tabs, event: string) {
  return { A: collect<Shout>(tabs.A, event), B: collect<Shout>(tabs.B, event), C: collect<Shout>(tabs.C, event) };
}

// ชื่อแท็บที่ได้ของ (ไว้พิมพ์ว่าใครได้บ้าง)
const who = (boxes: Record<string, unknown[]>) => Object.keys(boxes).filter((name) => boxes[name].length > 0).join(', ') || '(ไม่มีใครได้)';

// emit ไม่รอคำตอบ: ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา (แล้วคืนว่าเป็นจริงไหม)
async function until(condition: () => boolean, timeoutMs = 1000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

it("ตัวอย่าง: echo ส่ง 'shout:echo' ถึงคนส่งคนเดียว", async () => {
  const tabs = await threeTabs();
  const echo = { A: [] as Shout[], B: [] as Shout[], C: [] as Shout[] };
  listenEcho(tabs.A, (shout) => echo.A.push(shout));
  listenEcho(tabs.B, (shout) => echo.B.push(shout));
  listenEcho(tabs.C, (shout) => echo.C.push(shout));
  sendShout(tabs.A, 'ฮัลโหล');
  await until(() => echo.A.length > 0);
  await sleep(100);
  console.log("A ส่ง 'shout' แล้ว ใครได้ 'shout:echo':", who(echo));
  console.log('A ได้:', echo.A.map((s) => s.text), ' B ได้:', echo.B.map((s) => s.text), ' C ได้:', echo.C.map((s) => s.text));
  expect(echo.A.map((s) => s.text)).toEqual(['ฮัลโหล']);
  expect(echo.A[0].from).toBe(tabs.A.id);
  expect([...echo.B, ...echo.C]).toEqual([]);
});

exercise(1, "toEveryone ส่ง 'shout:all' ถึงทุกคน (รวมคนส่ง)", async () => {
  const tabs = await threeTabs();
  const all = inboxes(tabs, 'shout:all');
  const errors = collect(tabs.A, 'exception'); // Nest ส่ง 'exception' กลับมา ถ้า handler พัง
  sendShout(tabs.A, 'สวัสดีทุกคน');
  await until(() => all.A.length > 0 && all.B.length > 0 && all.C.length > 0);
  await sleep(100);
  console.log("A ส่ง 'shout' แล้ว ใครได้ 'shout:all':", who(all));
  expect(errors, 'handler พัง: this.server ยังเป็น undefined หรือเปล่า? (ติด @WebSocketServer() ที่ property server แล้วหรือยัง)').toEqual([]);
  expect(who(all), "ทุกแท็บ (A, B, C) ควรได้ 'shout:all' (ถ้าไม่มีใครได้ ดูชื่อ event ว่าสะกด 'shout:all' ตรงไหม; ถ้าได้แค่ A แปลว่าส่งผ่าน client ไม่ใช่ this.server)").toBe('A, B, C');
  expect(all.B, "สิ่งที่ส่งควรเป็น shout ทั้งก้อน { from, text } ครั้งเดียว").toEqual([{ from: tabs.A.id, text: 'สวัสดีทุกคน' }]);
  expect(all.A.length + all.C.length, 'แต่ละแท็บควรได้แค่ครั้งเดียว (ไม่ต้องวนลูปส่งเอง: this.server.emit ส่งถึงทุกคนในครั้งเดียว)').toBe(2);
});

exercise(2, "toOthers ส่ง 'shout:others' ถึงทุกคนยกเว้นคนส่ง", async () => {
  const tabs = await threeTabs();
  const others = inboxes(tabs, 'shout:others');
  sendShout(tabs.A, 'A เข้ามาแล้ว');
  const arrived = await until(() => others.B.length > 0 && others.C.length > 0);
  await sleep(100);
  console.log("A ส่ง 'shout' แล้ว ใครได้ 'shout:others':", who(others));
  expect(arrived, "B และ C ควรได้ 'shout:others' (ถ้าไม่มีใครได้ ดูชื่อ event ว่าสะกด 'shout:others' ตรงไหม; ถ้าได้แค่ A แปลว่าใช้ client.emit ที่ส่งถึงคนส่งคนเดียว)").toBe(true);
  expect(others.A, "A เป็นคนส่ง จึงไม่ควรได้ 'shout:others' (ถ้าได้ แปลว่าใช้ this.server.emit ที่ส่งถึงทุกคนรวมคนส่ง: ใช้ broadcast ของ client)").toEqual([]);
  expect(others.B, "สิ่งที่ส่งควรเป็น shout ทั้งก้อน { from, text } ครั้งเดียว").toEqual([{ from: tabs.A.id, text: 'A เข้ามาแล้ว' }]);

  sendShout(tabs.B, 'B ตอบ');
  await until(() => others.A.length > 0 && others.C.length > 1);
  await sleep(100);
  console.log("B ส่งบ้าง แล้ว ได้ 'shout:others':", { A: others.A.length, B: others.B.length, C: others.C.length });
  expect(others.A.map((s) => s.text), "พอ B เป็นคนส่ง A ควรได้ (คำว่า 'ยกเว้น' หมายถึงยกเว้นคนที่ส่ง event นั้น)").toEqual(['B ตอบ']);
  expect(others.B.map((s) => s.text), 'B ไม่ควรได้ของที่ตัวเองส่ง').toEqual(['A เข้ามาแล้ว']);
});

exercise(3, "listenShouts ฟัง 'shout:all' และ 'shout:others' แล้วเลิกฟังได้", async () => {
  // server จิ๋วของ check เอง: ส่งทั้งสองแบบให้ทันทีที่มีคน shout (จึงไม่ต้องรอข้อ 1 และ 2)
  const http = createServer();
  const io = new Server(http);
  const nsp = io.of('/lesson11');
  nsp.on('connection', (s) => {
    s.on('shout', (body: { text: string }) => {
      nsp.emit('shout:all', { from: s.id, text: body.text });
      s.broadcast.emit('shout:others', { from: s.id, text: body.text });
    });
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  try {
    const tabs = await threeTabs(`http://127.0.0.1:${(http.address() as AddressInfo).port}`);
    const got: { kind: ShoutKind; text: string }[] = [];
    const otherListener = collect<Shout>(tabs.B, 'shout:all'); // ตัวฟังอีกตัวบนแท็บเดียวกัน (เช่นของอีก component ในหน้า)
    const stop = listenShouts(tabs.B, (kind, shout) => got.push({ kind, text: shout.text }));

    sendShout(tabs.A, 'หนึ่ง');
    await until(() => got.length >= 2);
    await sleep(100);
    console.log('B ได้ (ก่อน stop):', JSON.stringify(got));
    expect(got.length, "A shout ครั้งเดียว B ควรได้ 2 ครั้ง ('shout:all' และ 'shout:others') ถ้าได้ 0 ดูชื่อ event ทั้งสองว่าสะกดตรงไหม").toBe(2);
    expect([...got].sort((x, y) => x.kind.localeCompare(y.kind)), "kind ควรบอกว่ามาทาง event ไหน: 'all' จาก 'shout:all' และ 'others' จาก 'shout:others' (สลับกันหรือเปล่า?)").toEqual([
      { kind: 'all', text: 'หนึ่ง' },
      { kind: 'others', text: 'หนึ่ง' },
    ]);

    stop();
    sendShout(tabs.A, 'สอง');
    await until(() => otherListener.length >= 2);
    await sleep(100);
    console.log('B ได้ (หลัง stop):', JSON.stringify(got));
    console.log('ตัวฟังอีกตัวของ B ได้:', otherListener.map((s) => s.text));
    expect(got.length, 'หลังเรียกฟังก์ชันที่คืนมา ไม่ควรได้อะไรเพิ่ม (off ครบทั้งสอง event หรือยัง? off ต้องได้ตัวฟังตัวเดิมที่ส่งให้ on)').toBe(2);
    expect(otherListener.map((s) => s.text), "ตัวฟัง 'shout:all' ตัวอื่นต้องยังทำงาน (ถ้าหายไปด้วย แปลว่าเรียก off('shout:all') โดยไม่ส่งตัวฟัง)").toEqual(['หนึ่ง', 'สอง']);
  } finally {
    io.close();
  }
});
