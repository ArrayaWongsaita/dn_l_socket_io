import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocketServer } from 'ws';

// บท 06: ข้อความในสายเป็นแค่ string (ฝั่ง server: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// สาย WebSocket ส่งได้แค่ string ไม่ส่ง object ตรง ๆ
// server จึงได้ string มา แล้วแปลงเป็น object ด้วย JSON.parse เพื่ออ่าน type กับ text
// ตอนตอบกลับต้องแปลง object เป็น string ด้วย JSON.stringify อีกครั้ง

let raw = ''; // ข้อความล่าสุดที่ server ได้รับ (ไว้ให้ check อ่าน)
export const lastRaw = () => raw;

export function startChatServer(port: number): Promise<WebSocketServer> {
  const wss = new WebSocketServer({ port });

  // ตัวอย่าง: string → object → string
  wss.on('connection', (socket) => {
    socket.on('message', (data) => {
      raw = String(data);
      const message = JSON.parse(raw) as { type: string; text: string };
      socket.send(JSON.stringify({ type: message.type, text: message.text, at: Date.now() }));
    });
  });

  return new Promise((resolve, reject) => {
    wss.once('listening', () => resolve(wss));
    wss.once('error', reject);
  });
}

@Module({})
export default class Lesson06Module implements OnModuleInit, OnModuleDestroy {
  private wss: WebSocketServer | null = null;

  async onModuleInit() {
    this.wss = await startChatServer(Number(process.env.LESSON_06_PORT ?? 3106));
  }

  async onModuleDestroy() {
    const wss = this.wss;
    if (!wss) return;
    for (const client of wss.clients) client.terminate();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    this.wss = null;
  }
}
