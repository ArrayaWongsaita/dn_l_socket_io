// check ของบท 12 (ไม่ต้องแก้ไฟล์นี้)   รันด้วย: pnpm chapter 12
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from 'socket.io';
import type { Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { collect, connectTo, exercises, sleep, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson12Module, { Lesson12Gateway, type Joined, type RoomsReply, type Said } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts', 'client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;
const opened: Socket[] = [];
const initialState = useLesson.getState();

beforeAll(async () => {
  server = await startLesson(Lesson12Module);
});
afterEach(() => {
  opened.splice(0).forEach((socket) => socket.close());
  useLesson.getState().socket?.close();
  useLesson.setState(initialState, true); // คืน store เป็นค่าเริ่มต้น แต่ละ test จะได้ไม่ปนกัน
});
afterAll(() => server.close());

// เปิดสามแท็บ A, B, C เข้า /lesson12
async function threeTabs(url = server.url) {
  const tabs = { A: await connectTo(url, '/lesson12'), B: await connectTo(url, '/lesson12'), C: await connectTo(url, '/lesson12') };
  opened.push(tabs.A, tabs.B, tabs.C);
  return tabs;
}
type Tabs = Awaited<ReturnType<typeof threeTabs>>;

// แทน socket id (สุ่มใหม่ทุกครั้ง) ด้วยชื่อแท็บ ไว้พิมพ์ให้อ่านง่าย
const named = (tabs: Tabs, value: unknown) =>
  JSON.parse(
    JSON.stringify(value ?? null, (_key, v) => {
      const name = (Object.keys(tabs) as (keyof Tabs)[]).find((tab) => tabs[tab].id === v);
      return name ? `(id ของ ${name})` : v;
    }),
  );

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

// รอ Promise ไม่เกิน ms; ไม่มาให้ fail พร้อมข้อความนี้ (แทนที่จะค้างจนหมดเวลาของ test)
function within<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([promise, sleep(ms).then(() => Promise.reject(new Error(message)))]);
}

// จัดห้องจากฝั่ง check เอง (ไม่ผ่านข้อ 1): ใช้ server ของ gateway สั่งให้ socket id นี้เข้าห้อง
function putInRoom(socket: Socket, room: string) {
  server.app.get(Lesson12Gateway).server.in(socket.id!).socketsJoin(room);
}

it("ตัวอย่าง: action mine ถาม server ว่าอยู่ห้องไหนบ้าง", async () => {
  const tabs = await threeTabs();
  useLesson.setState({ socket: tabs.A });
  const rooms = await useLesson.getState().mine();
  console.log('mine ได้:', named(tabs, rooms));
  const raw = tabs.A as unknown as { join?: unknown; rooms?: unknown };
  console.log('socket ฝั่ง client มี join/rooms ไหม:', typeof raw.join, typeof raw.rooms);
  expect(rooms).toEqual([tabs.A.id]);
});

exercise(1, "join ใส่ client เข้าห้อง แล้วตอบรายชื่อห้อง", async () => {
  const tabs = await threeTabs();
  const joined = { A: collect<Joined>(tabs.A, 'room:joined'), B: collect<Joined>(tabs.B, 'room:joined'), C: collect<Joined>(tabs.C, 'room:joined') };
  await tabs.B.emitWithAck('room:join', { room: 'red' });
  const reply: RoomsReply = await tabs.A.emitWithAck('room:join', { room: 'red' });
  console.log("A ส่ง 'room:join' { room: 'red' } ได้ ack:", named(tabs, reply));
  expect('rooms' in reply && Array.isArray(reply.rooms), 'ack ควรเป็น { rooms: [...] } (join ต้อง return array ของชื่อห้อง)').toBe(true);
  const rooms = (reply as { rooms: string[] }).rooms;
  expect(rooms, "ควรได้ห้อง id ของตัวเอง และ 'red' (ถ้าได้แค่ id ของตัวเอง แปลว่ายังไม่ได้ client.join หรือ join หลังจากอ่าน client.rooms แล้ว)").toEqual([tabs.A.id, 'red']);
  expect(await tabs.A.emitWithAck('room:mine'), "ถามซ้ำด้วย 'room:mine' ต้องเห็น red จริง (ห้องต้องมาจาก client.rooms ไม่ใช่ array ที่พิมพ์เอง)").toEqual([tabs.A.id, 'red']);

  await until(() => joined.B.length > 0);
  await sleep(100);
  console.log("ใครได้ 'room:joined' ตอน A เข้า red:", who(joined), named(tabs, joined.B));
  expect(joined.B, "B อยู่ red ก่อน จึงควรได้ข่าวว่า A เข้ามา (ถ้าไม่ได้ แปลว่า B ไม่ได้เข้าห้องจริง)").toEqual([{ room: 'red', id: tabs.A.id }]);
  expect([...joined.A, ...joined.C], 'A (คนเข้า) และ C (ไม่ได้อยู่ red) ไม่ควรได้').toEqual([]);

  const both: RoomsReply = await tabs.A.emitWithAck('room:join', { room: 'blue' });
  console.log("A เข้า 'blue' ต่อ ได้ ack:", named(tabs, both));
  expect(both, 'อยู่ได้หลายห้องพร้อมกัน: เข้า blue แล้ว red ต้องยังอยู่').toEqual({ rooms: [tabs.A.id, 'red', 'blue'] });
});

exercise(2, "say ส่ง 'room:said' ถึงทุกคนในห้องนั้น (รวมคนส่ง)", async () => {
  const tabs = await threeTabs();
  putInRoom(tabs.A, 'red');
  putInRoom(tabs.B, 'red');
  putInRoom(tabs.C, 'blue');
  const said = { A: collect<Said>(tabs.A, 'room:said'), B: collect<Said>(tabs.B, 'room:said'), C: collect<Said>(tabs.C, 'room:said') };
  const errors = collect(tabs.A, 'exception'); // Nest ส่ง 'exception' กลับมา ถ้า handler พัง

  expect(await tabs.A.emitWithAck('room:say', { room: 'red', text: 'สวัสดีห้องแดง' })).toEqual({ ok: true });
  await until(() => said.A.length > 0 && said.B.length > 0);
  await sleep(100);
  console.log("A (red) พูดในห้อง red แล้ว ใครได้ 'room:said':", who(said), ' (A, B อยู่ red; C อยู่ blue)');
  expect(errors, 'handler พัง: ดูว่าเรียก this.server.to(...) ถูกไหม').toEqual([]);
  expect(said.C, "C อยู่ blue ไม่ควรได้ข้อความของ red (ถ้าได้ แปลว่าส่งหาทั้ง namespace: ต้องเลือกห้องด้วย to(...) ก่อน emit)").toEqual([]);
  expect(who(said), "A และ B (ห้อง red) ควรได้ 'room:said' (ถ้าไม่มีใครได้ ดูชื่อ event 'room:said'; ถ้าได้แค่ B แปลว่าใช้ client.to ที่ข้ามคนส่ง ข้อนี้ใช้ this.server.to)").toBe('A, B');
  expect(said.B, 'สิ่งที่ส่งควรเป็น said ทั้งก้อน { room, from, text } ครั้งเดียว').toEqual([{ room: 'red', from: tabs.A.id, text: 'สวัสดีห้องแดง' }]);

  const outsider = await tabs.C.emitWithAck('room:say', { room: 'red', text: 'แอบพูดเข้าห้องแดง' });
  console.log('C (ไม่ได้อยู่ red) ลองพูดเข้า red ได้ ack:', outsider);

  console.log('B ออกจาก red ได้ ack:', named(tabs, await tabs.B.emitWithAck('room:leave', { room: 'red' })));
  await tabs.A.emitWithAck('room:say', { room: 'red', text: 'B ยังอยู่ไหม' });
  await until(() => said.A.length > 1);
  await sleep(100);
  console.log('A พูดอีกครั้ง (หลัง B ออก):', { A: said.A.length, B: said.B.length, C: said.C.length });
  expect(said.A.map((s) => s.text), 'A ยังอยู่ red ควรได้ข้อความครั้งที่สองด้วย').toEqual(['สวัสดีห้องแดง', 'B ยังอยู่ไหม']);
  expect(said.B.map((s) => s.text), 'B ออกจาก red แล้ว ไม่ควรได้ข้อความใหม่ของ red').toEqual(['สวัสดีห้องแดง']);
});

exercise(3, "join ขอเข้าห้องด้วย emitWithAck แล้วเก็บ rooms ที่ตัดห้องตัวเองออก", async () => {
  // server จิ๋วของ check เอง: เข้าห้องให้ทันทีแล้วตอบรายชื่อห้อง (จึงไม่ต้องรอข้อ 1)
  const http = createServer();
  const io = new Server(http);
  io.of('/lesson12').on('connection', (s) => {
    s.on('room:join', (body: { room?: string }, ack: (reply: RoomsReply) => void) => {
      if (body?.room !== 'red' && body?.room !== 'blue') return ack({ error: 'มีแค่ห้อง red กับ blue' });
      s.join(body.room);
      ack({ rooms: [...s.rooms] });
    });
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  try {
    const tabs = await threeTabs(`http://127.0.0.1:${(http.address() as AddressInfo).port}`);
    useLesson.setState({ socket: tabs.A, myId: tabs.A.id! });
    const hint = "join ไม่ได้คำตอบภายใน 2 วินาที: ใช้ emitWithAck หรือยัง? ชื่อ event สะกด 'room:join' ตรงไหม?";
    const red = await within(useLesson.getState().join('red'), 2000, hint);
    console.log("join('red') ได้:", named(tabs, red), '→ rooms:', useLesson.getState().rooms);
    expect(red, "ควรได้ { rooms: ['red'] } (ถ้าได้ undefined แปลว่ายังไม่ได้รอ ack; ถ้ามี id ของ A ปนมา แปลว่ายังไม่ได้ตัดห้องที่ชื่อเป็น socket.id ออก)").toEqual({ rooms: ['red'] });
    expect(useLesson.getState().rooms, 'action join ควรเก็บ rooms ลง state ด้วย set({ rooms })').toEqual(['red']);
    const blue = await within(useLesson.getState().join('blue'), 2000, hint);
    console.log("join('blue') ได้:", named(tabs, blue), '→ rooms:', useLesson.getState().rooms);
    expect(blue, "เข้า blue ต่อ ควรได้ทั้งสองห้อง { rooms: ['red', 'blue'] } (ส่ง { room } ตามชื่อที่ได้มาหรือเปล่า?)").toEqual({ rooms: ['red', 'blue'] });
    expect(useLesson.getState().rooms, 'rooms ใน state ควรตาม ack ล่าสุด').toEqual(['red', 'blue']);
    const wrong = await within(useLesson.getState().join('green' as 'red'), 2000, hint);
    console.log("join('green') ได้:", wrong, '→ rooms:', useLesson.getState().rooms);
    expect(wrong, 'ถ้า server ตอบ { error } ควรคืน { error } นั้นตามเดิม').toEqual({ error: 'มีแค่ห้อง red กับ blue' });
    expect(useLesson.getState().rooms, 'ack ที่เป็น error ไม่ควรล้างห้องที่อยู่เดิม').toEqual(['red', 'blue']);
  } finally {
    io.close();
  }
});
