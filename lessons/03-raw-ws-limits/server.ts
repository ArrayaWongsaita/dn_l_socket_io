import type { AddressInfo } from 'node:net';
import { Injectable, Logger, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocket, WebSocketServer } from 'ws';

// บท 03: ข้อจำกัดของ WebSocket ดิบ (ฝั่ง server)
//
// ฝึก: JSON.stringify, JSON.parse, ช่อง type ของข้อความ, วนลูป wss.clients, readyState
//
// ห้องแชทจิ๋วด้วย ws: ทุกคนต่อเข้าห้องเดียวกัน ตั้งชื่อเล่นได้ และพิมพ์ข้อความให้ทุกคนเห็น
// บทนี้ใช้ WebSocket ส่งข้อความแบบ string เราจึงแปลง object เป็น JSON ไปกลับ,
// ใส่ช่อง type ไว้บอกว่าข้อความนี้คืออะไร แล้วแยกทางเอง, และวนส่งหาทุกคนเอง
// ส่วน reconnect ไม่มีเลย: server ล่มแล้วกลับมา browser ก็ยังหลุดอยู่ (บท 04 Socket.IO ทำเรื่องพวกนี้ให้)
//
// ข้อความที่วิ่งในสาย (เป็น JSON ทุกข้อความ):
//   browser -> server   { type: 'nick', name }   ตั้งชื่อเล่น
//                       { type: 'chat', text }   พิมพ์ข้อความถึงทุกคน
//   server -> browser   { type: 'system', text }  ข้อความจากระบบ (ส่งหาคนเดียว)
//                       { type: 'chat', from, text }  ข้อความแชท (ส่งหาทุกคน)
//                       { type: 'error', text }   ข้อความที่อ่านไม่ออก (ส่งหาคนส่ง)
//
// ตัวอย่าง: sendJson แปลง object เป็น JSON แล้วส่งหา socket เดียว (เขียนเสร็จแล้ว server ใช้ทักทายคนที่เพิ่งต่อเข้ามา)
//   socket.send(JSON.stringify(message));

export type ChatIn = { type: 'nick'; name: string } | { type: 'chat'; text: string };
export type ChatOut = { type: 'system'; text: string } | { type: 'chat'; from: string; text: string } | { type: 'error'; text: string };

export function sendJson(socket: WebSocket, message: ChatOut): void {
  socket.send(JSON.stringify(message));
}

// อ่านซองได้แล้ว แต่ยังไม่รู้ว่าเป็นข้อความแชทที่ใช้ได้หรือไม่
type MessageEnvelope = { type: string; name?: unknown; text?: unknown };

function isChatIn(message: MessageEnvelope | null): message is ChatIn {
  if (message?.type === 'nick') return typeof message.name === 'string';
  if (message?.type === 'chat') return typeof message.text === 'string';
  return false;
}

// ข้อ 1: แปลงข้อความ (string) ที่ได้รับเป็น object
//   - ถ้าเป็น JSON ของ object ที่มีช่อง type เป็น string ให้คืน object นั้น แม้ยังไม่รู้จัก type
//   - ถ้าอ่าน JSON ไม่ได้ หรือ type ไม่ใช่ string ให้คืน null โดยไม่ throw
// แนวทาง: ห่อ JSON.parse ด้วย try/catch แล้วดู typeof ของ type ขั้นนี้ยังไม่ตรวจ name หรือ text
export function parseMessage(raw: string): MessageEnvelope | null {
  try {
    const message = JSON.parse(raw);
    return typeof message?.type === 'string' ? message : null;
  } catch {
    return null;
  }
}

// ข้อ 2: ส่ง message หาทุก socket ใน clients ที่ยังต่ออยู่
// แนวทาง: วนลูป for...of บน clients ส่งเฉพาะ socket ที่ readyState เท่ากับ WebSocket.OPEN และใช้ sendJson ด้านบน
export function broadcast(clients: Iterable<WebSocket>, message: ChatOut): void {
  for (const socket of clients) {
    if (socket.readyState === WebSocket.OPEN) sendJson(socket, message);
  }
}

@Injectable()
export class ChatServer implements OnModuleInit, OnModuleDestroy {
  wss: WebSocketServer | null = null;
  port = 0;
  readonly names = new Map<WebSocket, string>();
  private guests = 0;
  private readonly logger = new Logger('Lesson03');

  // pnpm dev: เปิด ws บนพอร์ต 3003 (เปลี่ยนได้ด้วย LESSON03_WS_PORT; check ใช้พอร์ต 0 = พอร์ตว่างใดก็ได้)
  async onModuleInit() {
    await this.start(Number(process.env.LESSON03_WS_PORT ?? 3003));
  }

  onModuleDestroy() {
    return this.stop();
  }

  // เปิด WebSocket server แล้วคืนพอร์ตที่ได้
  start(port: number): Promise<number> {
    return new Promise((resolve) => {
      const wss = new WebSocketServer({ port });
      wss.once('listening', () => {
        this.port = (wss.address() as AddressInfo).port;
        resolve(this.port);
      });
      wss.once('error', (error) => {
        this.logger.error(`เปิด ws บนพอร์ต ${port} ไม่ได้ (${error.message})`);
        resolve(0);
      });
      wss.on('connection', (socket) => {
        const name = `guest-${++this.guests}`;
        this.names.set(socket, name);
        sendJson(socket, { type: 'system', text: `ยินดีต้อนรับ ตอนนี้คุณชื่อ ${name}` });
        socket.on('message', (raw) => this.handleMessage(socket, raw.toString()));
        socket.on('close', () => this.names.delete(socket));
      });
      this.wss = wss;
    });
  }

  // ปิด server: ตัดสายของทุกคน แล้วหยุดรับคนใหม่ (ใช้ดูว่าไม่มี reconnect)
  stop(): Promise<void> {
    const wss = this.wss;
    this.wss = null;
    if (!wss) return Promise.resolve();
    for (const socket of wss.clients) socket.terminate();
    return new Promise((resolve) => wss.close(() => resolve()));
  }

  // ข้อ 3: จัดการข้อความหนึ่งข้อความจาก socket แยกทางตามช่อง type
  //   - 'nick': จำชื่อใหม่ใน this.names แล้วส่ง { type: 'system', text: 'ตอนนี้คุณชื่อ <ชื่อ>' } หาคนส่งคนเดียว
  //   - 'chat': ส่ง { type: 'chat', from: <ชื่อของคนส่ง>, text } หาทุกคนใน this.wss.clients
  //   - ถ้า message เป็น null (อ่านไม่ออก, type อื่น หรือช่องไม่ครบ): ส่ง { type: 'error', text: <บอกว่าผิดอะไร> } หาคนส่ง
  // แนวทาง: ใช้ message ที่เตรียมไว้ข้างล่าง แยกทางตาม type แล้วใช้ sendJson หรือ broadcast ตามคนที่ควรได้รับ
  handleMessage(socket: WebSocket, raw: string): void {
    const parsed = parseMessage(raw);
    // ตรวจ name ของ nick และ text ของ chat ก่อนส่งให้โค้ดของข้อ 3 ใช้
    const message = isChatIn(parsed) ? parsed : null;
    switch (message?.type) {
      case 'nick':
        this.names.set(socket, message.name);
        sendJson(socket, { type: 'system', text: `ตอนนี้คุณชื่อ ${message.name}` });
        break;
      case 'chat':
        broadcast(this.wss?.clients ?? [], { type: 'chat', from: this.names.get(socket) ?? '?', text: message.text });
        break;
      default:
        sendJson(socket, { type: 'error', text: `อ่านไม่ออก ไม่รู้จัก type หรือช่องไม่ครบ: ${raw}` });
    }
  }
}

@Module({ providers: [ChatServer] })
export default class Lesson03Module {}
