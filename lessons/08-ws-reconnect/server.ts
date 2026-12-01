import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocket, WebSocketServer } from 'ws';

// บท 08: สายหลุดแล้วไม่กลับมาเอง (ฝั่ง server: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// server ตัวนี้เหมือนบท 07: รับข้อความ JSON แล้วส่งต่อให้ทุกสายที่ยังเปิดอยู่
// เพิ่ม dropAll() ไว้ให้ check ใช้จำลองสายหลุด: terminate ทุกสายที่ต่ออยู่
// (terminate = ตัดสายทันทีโดยไม่บอกลาก่อน)

let server: WebSocketServer | null = null;

export function startChatServer(port: number): Promise<WebSocketServer> {
  const wss = new WebSocketServer({ port });
  server = wss;

  // วนส่งข้อความให้ทุกสายที่ยังเปิดอยู่ (เหมือนบท 07)
  wss.on('connection', (socket) => {
    socket.on('message', (data) => {
      const message = JSON.parse(String(data)) as { type: string; text: string };
      const text = JSON.stringify({ type: message.type, text: message.text, at: Date.now() });

      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) client.send(text);
      }
    });
  });

  return new Promise((resolve, reject) => {
    wss.once('listening', () => resolve(wss));
    wss.once('error', reject);
  });
}

// ตัดสายทุกเส้นจากฝั่ง server (จำลองสายหลุด) — check เรียกใช้
export function dropAll(): void {
  for (const client of server?.clients ?? []) client.terminate();
}

@Module({})
export default class Lesson08Module implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await startChatServer(Number(process.env.LESSON_08_PORT ?? 3108));
  }

  async onModuleDestroy() {
    const wss = server;
    if (!wss) return;
    for (const client of wss.clients) client.terminate();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    server = null;
  }
}
