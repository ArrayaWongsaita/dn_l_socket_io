import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocketServer } from 'ws';

// บท 03: WebSocket ต่อและรอให้สายเปิด (ฝั่ง server: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// echo server ตัวจิ๋วด้วย package ws: ได้ข้อความอะไรมา ส่งข้อความเดิมกลับไป
// เปิดที่ ws://localhost:3103 (เปลี่ยนได้ด้วย LESSON_03_PORT)

export function startEchoServer(port: number): Promise<WebSocketServer> {
  const wss = new WebSocketServer({ port });
  wss.on('connection', (client) => {
    client.on('message', (data) => client.send(data.toString()));
  });
  return new Promise((resolve, reject) => {
    wss.once('listening', () => resolve(wss));
    wss.once('error', reject);
  });
}

@Module({})
export default class Lesson03Module implements OnModuleInit, OnModuleDestroy {
  private wss: WebSocketServer | null = null;

  async onModuleInit() {
    this.wss = await startEchoServer(Number(process.env.LESSON_03_PORT ?? 3103));
  }

  async onModuleDestroy() {
    const wss = this.wss;
    if (!wss) return;
    for (const client of wss.clients) client.terminate();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    this.wss = null;
  }
}
