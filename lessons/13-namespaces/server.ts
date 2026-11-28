import { Logger, Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, type OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';

// บท 13: Namespaces (ฝั่ง server)
//
// ฝึก: @WebSocketGateway({ namespace }), gateway สองตัวใน module เดียว, ชื่อ event ซ้ำกันได้คนละ namespace
//
// namespace คือ "ช่อง" ที่ client เลือกต่อเอง: /lesson13-news กับ /lesson13-sports เป็นคนละช่อง
// แต่ละ namespace มี gateway ของมันเอง (handler เป็นของตัวเอง this.server ก็ถึงแค่คนในช่องนั้น)
// ชื่อ event 'headline' ซ้ำกันได้: ข่าวที่ส่งใน /lesson13-news ไม่ไปถึงคนที่ต่อ /lesson13-sports
// ต่างจากห้อง (บท 12): ห้องอยู่ข้างใน namespace เดียว และ server เป็นคนเลือกว่าใครอยู่ห้องไหน
//
// ตัวอย่าง: NewsGateway ช่องข่าว (เขียนเสร็จแล้ว) รับ 'headline' แล้วส่ง 'headline:new' ถึงทุกคนใน /lesson13-news
//   afterInit(server) { this.name = server.name; }   ← Nest ส่ง namespace ของ gateway นี้มาให้ตอนเริ่ม

export type Channel = 'news' | 'sports';
export type Headline = { channel: Channel; from: string; text: string };

// รับ body อะไรมาก็ได้ แต่ยอมเฉพาะ { text: string } ที่ไม่ว่าง (ข้อมูลจาก client เชื่อไม่ได้ แบบบท 07)
export function toHeadline(channel: Channel, from: string, body: unknown): Headline | null {
  const raw = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
  const text = typeof raw === 'string' ? raw.trim().slice(0, 100) : '';
  return text ? { channel, from, text } : null;
}

const cors = { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' };

@WebSocketGateway({ namespace: 'lesson13-news', cors })
export class NewsGateway implements OnGatewayInit {
  private readonly logger = new Logger('Lesson13News');
  @WebSocketServer() server!: Namespace;
  name = '';

  afterInit(server: Namespace): void {
    this.name = server.name;
    this.logger.log(`พร้อมที่ ${server.name}`);
  }

  @SubscribeMessage('headline')
  onHeadline(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): void {
    const headline = toHeadline('news', client.id, body);
    if (!headline) return;
    this.server.emit('headline:new', headline);
  }
}

@WebSocketGateway({ namespace: 'lesson13-sports', cors })
export class SportsGateway implements OnGatewayInit {
  private readonly logger = new Logger('Lesson13Sports');
  @WebSocketServer() server!: Namespace;
  name = '';

  // ข้อ 1: ติด @WebSocketGateway ที่ class SportsGateway ให้อยู่ namespace 'lesson13-sports' (cors แบบ NewsGateway)
  //        แล้วใน afterInit จดชื่อ namespace ที่ได้ไว้ที่ this.name
  // แนวทาง: ดู decorator ของ NewsGateway: ต่างกันแค่ชื่อช่อง ถ้าไม่มี decorator นี้ Nest ไม่นับ class นี้เป็น gateway เลย
  afterInit(server: Namespace): void {
    this.name = server.name;
    this.logger.log(`พร้อมที่ ${server.name}`);
  }

  // ข้อ 2: ติด @SubscribeMessage('headline') ที่ method นี้ แล้วส่งข่าวกีฬา (channel 'sports') ถึงทุกคนใน namespace นี้ ทาง event 'headline:new'
  // แนวทาง: ชื่อ event ซ้ำกับของ NewsGateway ได้ เพราะคนละ namespace; ส่งผ่าน this.server แบบบท 11
  @SubscribeMessage('headline')
  onHeadline(@ConnectedSocket() client: Socket, @MessageBody() body: unknown): void {
    const headline = toHeadline('sports', client.id, body);
    if (!headline) return;
    this.server.emit('headline:new', headline);
  }
}

// gateway สองตัวใน module เดียว: แต่ละตัวเปิด namespace ของมันเอง
@Module({ providers: [NewsGateway, SportsGateway] })
export default class Lesson13Module {}
