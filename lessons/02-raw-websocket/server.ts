import { Injectable, Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocketServer } from 'ws';

// บท 02: WebSocket ดิบ (ฝั่ง server: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// echo server ที่ใช้ package ws เปิดพอร์ตของตัวเอง: ws://localhost:3002 (เปลี่ยนได้ด้วย LESSON02_WS_PORT)
//   - ต่อติดปุ๊บ server ส่ง "welcome: ..." มาเองทันที (ไม่มีใครถาม)
//   - ส่งข้อความอะไรมา server ตอบกลับ "echo: <ข้อความนั้น>"
//   - ทุก 5 วินาที server ส่ง "tick 1", "tick 2", ... มาเองเรื่อยๆ จนกว่าจะปิดสาย
//
// สังเกต: ต่างจากบท 01 ตรงที่ server ส่งหา browser เองได้ เพราะสายยังเปิดค้างอยู่

export const WELCOME = 'welcome: ยินดีต้อนรับสู่ echo server';

@Injectable()
export class EchoServer implements OnModuleInit, OnModuleDestroy {
  private wss: WebSocketServer | null = null;
  port = 0; // พอร์ตที่เปิดจริง (check เปิดบนพอร์ต 0 = พอร์ตว่างอะไรก็ได้)
  tickMs = 5000; // server ส่ง tick ทุกกี่ ms (ใช้กับสายที่ต่อเข้ามาหลังจากนี้)
  handshake: { request: string; upgrade: string; response: string } | null = null; // handshake ล่าสุด
  lastClose: { code: number; reason: string } | null = null; // สายล่าสุดที่ปิดไป ปิดด้วย code และ reason อะไร

  // จำนวนสายที่ยังเปิดอยู่
  get clients(): number {
    return this.wss?.clients.size ?? 0;
  }

  async onModuleInit() {
    const wss = new WebSocketServer({ port: Number(process.env.LESSON02_WS_PORT ?? 3002) });
    this.wss = wss;

    // handshake: browser ขอ "Upgrade: websocket" มากับ HTTP GET แล้ว server ตอบ 101 Switching Protocols
    wss.on('headers', (headers, request) => {
      this.handshake = { request: `${request.method} ${request.url}`, upgrade: String(request.headers.upgrade), response: headers[0] ?? '' };
    });

    wss.on('connection', (client) => {
      client.send(WELCOME);
      let n = 0;
      const timer = setInterval(() => client.send(`tick ${++n}`), this.tickMs);
      client.on('message', (data) => client.send(`echo: ${data.toString()}`));
      client.on('close', (code, reason) => {
        clearInterval(timer);
        this.lastClose = { code, reason: reason.toString() };
      });
    });

    await new Promise<void>((resolve, reject) => {
      wss.once('listening', resolve);
      wss.once('error', reject);
    });
    const address = wss.address();
    this.port = typeof address === 'object' && address ? address.port : 0;
  }

  async onModuleDestroy() {
    const wss = this.wss;
    if (!wss) return;
    for (const client of wss.clients) client.terminate();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    this.wss = null;
  }
}

@Module({ providers: [EchoServer] })
export default class Lesson02Module {}
