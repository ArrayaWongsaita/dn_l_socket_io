import { Logger, Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, type OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

// บท 14: ระบุตัวตนตอน handshake (ฝั่ง server)
//
// ฝึก: server.use(middleware), socket.handshake.auth, socket.data, next() / next(new Error(...))
//
// client ส่ง token มากับ handshake ใน auth: io(url, { auth: { token } }) ครั้งเดียวตอนต่อ ไม่ต้องแนบทุกข้อความ
// middleware ที่ลงทะเบียนด้วย server.use ทำงานกับทุก socket ก่อน connect: next() = ให้ผ่าน, next(new Error(ข้อความ)) = ไม่ให้ต่อ
// (client ได้ 'connect_error' พร้อมข้อความนั้น) ผ่านแล้วเก็บผู้ใช้ไว้ที่ socket.data.user ทุก handler อ่านได้จาก client.data.user
// ชื่อคนส่งจึงมาจาก server เสมอ ไม่ใช่จาก body ที่ client พิมพ์อะไรมาก็ได้
//
// ตัวอย่าง: หาผู้ใช้จาก token ในตาราง tokens (เขียนเสร็จแล้ว)
//   findUser('token-alice') ได้ { id: 1, name: 'Alice' }   findUser('อะไรก็ได้') ได้ null

export type User = { id: number; name: string };
export type Said = { from: string; text: string };

// ตาราง token → ผู้ใช้ (แทนระบบล็อกอินจริง: บทนี้ยังไม่มีฐานข้อมูล id ตรงกับ seed ของบท 16)
export const tokens: Record<string, User> = {
  'token-alice': { id: 1, name: 'Alice' },
  'token-bob': { id: 2, name: 'Bob' },
  'token-carol': { id: 3, name: 'Carol' },
  'token-dave': { id: 4, name: 'Dave' },
};

// ข้อความที่ client ได้ใน connect_error เมื่อ token ไม่ผ่าน
export const REJECTED = 'ไม่รู้จัก token นี้';

export function findUser(token: unknown): User | null {
  if (typeof token !== 'string') return null;
  if (!Object.hasOwn(tokens, token)) return null;
  return tokens[token];
}

// อ่าน text จาก body แบบบท 07 (ข้อมูลจาก client เชื่อไม่ได้): ได้ข้อความที่ไม่ว่าง หรือ '' ถ้าไม่มี
export function toText(body: unknown): string {
  const raw = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
  return typeof raw === 'string' ? raw.trim().slice(0, 100) : '';
}

@WebSocketGateway({
  namespace: 'lesson14',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson14Gateway implements OnGatewayInit {
  private readonly logger = new Logger('Lesson14');

  @WebSocketServer()
  server!: Namespace;

  // Nest เรียก afterInit ครั้งเดียวตอน namespace /lesson14 พร้อม: ลงทะเบียน middleware ที่นี่ (ก่อนมีใครต่อ)
  afterInit(server: Namespace): void {
    server.use((socket, next) => this.authenticate(socket, next));
  }

  // ข้อ 1: อ่าน token จาก handshake ของ socket แล้วหาผู้ใช้ด้วย findUser
  //        เจอ: เก็บผู้ใช้ไว้ที่ socket.data.user แล้วให้ผ่าน   ไม่เจอ: ไม่ให้ต่อ พร้อมข้อความ REJECTED
  // แนวทาง: token อยู่ใน socket.handshake.auth (ไม่ใช่ query) และทุกทางต้องเรียก next ครั้งเดียว ไม่อย่างนั้น client ค้าง
  authenticate(socket: Socket, next: (err?: Error) => void): void {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void socket;
    next(); // ตอนนี้ปล่อยทุกคนผ่านโดยไม่รู้ว่าเป็นใคร
  }

  // บอก client ว่า server รู้จักเขาเป็นใคร (ack แบบบท 09): ผู้ใช้ที่ middleware เก็บไว้ หรือ null
  // (ห่อไว้ใน { user } เพราะ Nest ไม่ตอบ ack เลยถ้า handler คืน null หรือ undefined)
  @SubscribeMessage('whoami')
  whoami(@ConnectedSocket() client: Socket): { user: User | null } {
    return { user: client.data.user ?? null };
  }

  // client ส่ง 'say' { text } มา: ประทับชื่อคนส่ง แล้วส่งหาทุกคนใน namespace ทาง 'said' (แบบบท 11)
  @SubscribeMessage('say')
  onSay(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): void {
    const said = this.stamp(client, body);
    if (!said) return;
    this.logger.log(`${said.from}: "${said.text}"`);
    this.server.emit('said', said);
  }

  // ข้อ 2: สร้าง Said จาก body: text จาก toText(body) และ from เป็นชื่อของผู้ใช้ที่ต่อ socket นี้อยู่ (ถ้า text ว่าง คืน null)
  // แนวทาง: body มาจาก client แอบใส่ชื่อคนอื่นมาก็ได้ ชื่อที่เชื่อได้คือที่ middleware เก็บไว้กับ socket
  stamp(client: Socket, body: unknown): Said | null {
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    void client;
    void body;
    return null;
  }
}

@Module({ providers: [Lesson14Gateway] })
export default class Lesson14Module {}
