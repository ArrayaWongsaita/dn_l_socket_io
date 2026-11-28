// check ของบท 13 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 13
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import { io as connectRaw, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { listenHeadlines, openChannels, openNews, postHeadline } from './client.ts';
import Lesson13Module, { type Headline, NewsGateway, SportsGateway } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];

beforeAll(async () => {
  server = await startLesson(Lesson13Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
});
afterAll(() => server.close());

// เปิดแท็บหนึ่งเข้า namespace หนึ่ง; ถ้าต่อไม่ติด บอกเป็นภาษาไทยว่าเพราะอะไร
async function tab(namespace: string, url = server.url): Promise<Socket> {
  try {
    const socket = await connectTo(url, namespace);
    opened.push(socket);
    return socket;
  } catch (error) {
    throw new Error(`ต่อ ${namespace} ไม่ได้ (${(error as Error).message}): ยังไม่มี gateway ของ namespace นี้ (ทำข้อ 1 หรือยัง? ชื่อใน decorator สะกดตรงไหม)`);
  }
}

// ต่อ socket ที่ยังไม่ต่อ แล้วคืนว่าได้อะไร: 'ต่อติด' หรือข้อความของ connect_error
function connectNow(socket: Socket): Promise<string> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('ไม่ตอบภายใน 2000 ms'), 2000);
    socket.once('connect', () => {
      clearTimeout(timer);
      resolve('ต่อติด');
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timer);
      resolve(error.message);
    });
    socket.connect();
  });
}

// emit ไม่รอคำตอบ: ถาม condition ซ้ำทุก 20 ms จนเป็นจริง หรือครบเวลา (แล้วคืนว่าเป็นจริงไหม)
async function until(condition: () => boolean, timeoutMs = 1000): Promise<boolean> {
  for (let waited = 0; waited < timeoutMs; waited += 20) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

const texts = (list: Headline[]) => list.map((h) => `${h.channel}: ${h.text}`);

it('ตัวอย่าง: openNews ต่อ /lesson13-news แล้วข่าวถึงทุกคนในช่องข่าว', async () => {
  const reader = await tab('/lesson13-news');
  const got: Headline[] = [];
  listenHeadlines(reader, (h) => got.push(h));
  const writer = openNews(server.url);
  opened.push(writer);
  console.log('openNews ต่อ /lesson13-news ได้:', await connectNow(writer));
  postHeadline(writer, 'ฝนตกทั่วกรุง');
  await until(() => got.length > 0);
  console.log('อีกแท็บในช่องข่าวได้:', texts(got));
  console.log('NewsGateway ได้ namespace (afterInit):', server.app.get(NewsGateway).name);
  expect(texts(got), 'ควรได้ข่าวครั้งเดียว (ถ้าได้ซ้ำสองครั้ง: มี gateway สองตัวใน namespace เดียวกัน ก๊อปชื่อช่องข่าวไปใส่ SportsGateway หรือเปล่า?)').toEqual(['news: ฝนตกทั่วกรุง']);
});

it('ตัวอย่าง: namespace ที่ไม่มี gateway ต่อไม่ติด', async () => {
  const lost = connectRaw(server.url + '/lesson13-weather', { forceNew: true, autoConnect: false, reconnection: false });
  opened.push(lost);
  console.log('ต่อ /lesson13-weather (ไม่มี gateway) ได้:', await connectNow(lost));
});

exercise(1, "SportsGateway อยู่ namespace 'lesson13-sports'", async () => {
  const name = server.app.get(SportsGateway).name;
  console.log('SportsGateway ได้ namespace (afterInit):', name || '(ว่าง)');
  expect(name, "afterInit ควรจดชื่อ namespace ไว้ที่ this.name (ถ้าว่าง: ติด @WebSocketGateway ที่ class หรือยัง? ไม่มี decorator นี้ Nest ไม่เรียก afterInit)").not.toBe('');
  expect(name, "ชื่อ namespace ควรเป็น '/lesson13-sports' (ก๊อป decorator จาก NewsGateway แล้วลืมเปลี่ยนชื่อช่องหรือเปล่า?)").toBe('/lesson13-sports');
  const sports = connectRaw(server.url + '/lesson13-sports', { forceNew: true, autoConnect: false, reconnection: false });
  opened.push(sports);
  const result = await connectNow(sports);
  console.log('ต่อ /lesson13-sports ได้:', result);
  expect(result, "ต่อ /lesson13-sports ควรติด (ถ้าได้ Invalid namespace แปลว่ายังไม่มี gateway ของช่องนี้)").toBe('ต่อติด');
});

exercise(2, "ช่องกีฬารับ 'headline' ของตัวเอง ไม่ปนกับช่องข่าว", async () => {
  const news = await tab('/lesson13-news');
  const fanA = await tab('/lesson13-sports');
  const fanB = await tab('/lesson13-sports');
  const inbox = { news: collect<Headline>(news, 'headline:new'), fanA: collect<Headline>(fanA, 'headline:new'), fanB: collect<Headline>(fanB, 'headline:new') };
  const errors = collect(fanA, 'exception'); // Nest ส่ง 'exception' กลับมา ถ้า handler พัง

  postHeadline(fanA, 'ประตู!');
  const arrived = await until(() => inbox.fanA.length > 0 && inbox.fanB.length > 0);
  await sleep(100);
  console.log("fanA ส่ง 'headline' ในช่องกีฬา:", JSON.stringify({ news: texts(inbox.news), fanA: texts(inbox.fanA), fanB: texts(inbox.fanB) }));
  expect(errors, 'handler พัง: this.server ยังเป็น undefined หรือเปล่า?').toEqual([]);
  expect(arrived, "ทุกคนในช่องกีฬา (fanA, fanB) ควรได้ 'headline:new' (ถ้าไม่มีใครได้: ติด @SubscribeMessage('headline') หรือยัง สะกดชื่อ event ตรงไหม; ถ้า fanA ไม่ได้ แปลว่าใช้ broadcast ที่ข้ามคนส่ง)").toBe(true);
  expect(inbox.fanB, "ข่าวกีฬาควรเป็น { channel: 'sports', from, text } ครั้งเดียว (channel เป็น 'news' หรือเปล่า?)").toEqual([{ channel: 'sports', from: fanA.id, text: 'ประตู!' }]);
  expect(inbox.news, "แท็บที่ต่อ /lesson13-news ไม่ควรได้ข่าวกีฬา (ชื่อ event เดียวกัน แต่คนละ namespace)").toEqual([]);

  postHeadline(news, 'ข่าวเช้า');
  await until(() => inbox.news.length > 0);
  await sleep(100);
  console.log("news ส่ง 'headline' ชื่อเดียวกันในช่องข่าว:", JSON.stringify({ news: texts(inbox.news), fanA: texts(inbox.fanA), fanB: texts(inbox.fanB) }));
  expect(texts(inbox.news), "ช่องข่าวควรได้ข่าวของตัวเอง จาก NewsGateway").toEqual(['news: ข่าวเช้า']);
  expect(texts(inbox.fanA), "ช่องกีฬาไม่ควรได้ข่าวของช่องข่าว").toEqual(['sports: ประตู!']);
});

exercise(3, 'openChannels ได้ socket สองช่องบนสายเส้นเดียว', async () => {
  // server จิ๋วของ check เอง: มีทั้งสอง namespace (จึงไม่ต้องรอข้อ 1)
  const http = createServer();
  const io = new Server(http);
  io.of('/lesson13-news');
  io.of('/lesson13-sports');
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  try {
    const first = openChannels(url);
    opened.push(first.news, first.sports);
    expect(first.news.connected || first.sports.connected, 'openChannels ยังไม่ควรต่อเอง (ปิด autoConnect หรือยัง?) หน้าเว็บเป็นคนเรียก connect()').toBe(false);
    const results = [await connectNow(first.news), await connectNow(first.sports)];
    expect(results, "ทั้งสองช่องควรต่อติด (ถ้าได้ Invalid namespace: ชื่อช่องสะกดตรงไหม url ของ Manager ไม่ต้องมีชื่อช่อง)").toEqual(['ต่อติด', 'ต่อติด']);
    const inNews = io.of('/lesson13-news').sockets.has(first.news.id ?? '');
    const inSports = io.of('/lesson13-sports').sockets.has(first.sports.id ?? '');
    expect([inNews, inSports], "news ควรอยู่ใน /lesson13-news และ sports ใน /lesson13-sports (สลับกันหรือเปล่า?)").toEqual([true, true]);
    console.log('news.io === sports.io ได้:', first.news.io === first.sports.io);
    console.log('สายที่ server เห็น (engine.clientsCount) ได้:', io.engine.clientsCount, ' socket ในสองช่อง ได้:', io.of('/lesson13-news').sockets.size + io.of('/lesson13-sports').sockets.size);
    expect(first.news.io === first.sports.io, 'socket สองช่องควรได้ Manager ตัวเดียวกัน (สร้าง Manager ตัวเดียว แล้วขอ socket ทั้งสองช่องจากมัน: ไม่ใช้ forceNew)').toBe(true);
    expect(io.engine.clientsCount, 'server ควรเห็นสายเส้นเดียว').toBe(1);

    const again = openChannels(url);
    opened.push(again.news, again.sports);
    console.log('เรียกซ้ำ: คู่ใหม่ใช้สายเดียวกันเอง ได้:', again.news.io === again.sports.io, ' ใช้สายของคู่แรก ได้:', again.news.io === first.news.io);
    expect(again.news.io === again.sports.io, 'เรียกซ้ำแล้วคู่ใหม่ต้องยังแชร์สายกันเอง (io() สองครั้งยืม Manager ที่จำไว้ได้แค่ครั้งแรก: สร้าง Manager เองตัวเดียวต่อการเรียก)').toBe(true);
    expect(again.news.io === first.news.io, 'การเรียกแต่ละครั้งควรได้ Manager ตัวใหม่ของมันเอง').toBe(false);
  } finally {
    io.close();
  }
});
