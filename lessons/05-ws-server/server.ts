import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocketServer } from 'ws';

// บท 05: WebSocket ฝั่ง server: echo (ฝั่ง server)
//
// ฝึก: WebSocketServer, on('connection'), send
//
// server คือฝั่งที่รอรับสาย: พอมีคนต่อเข้ามา จะได้ socket ของคนนั้นมาหนึ่งตัว
// แล้วจึงฟังข้อความที่ client ส่งมา และตอบกลับไปทาง socket เดิม
// บท 04 เราใช้ client ส่ง-รับ; บทนี้สลับบทบาท: เราจะเขียน server เอง
// ข้อความที่ได้จาก 'message' เป็น Buffer ไม่ใช่ string

export function startEchoServer(port: number): Promise<WebSocketServer> {
  // ตัวอย่าง: new WebSocketServer({ port }) เปิด server รอรับสายที่พอร์ตนั้น
  const wss = new WebSocketServer({ port });

  // ข้อ 1: ให้ server ตอบทุกข้อความด้วยข้อความเดิม (echo)
  // แนวทาง: wss.on('connection', (socket) => …) เรียกทุกครั้งที่มีคนต่อเข้ามา ในนั้นฟัง 'message' ของ socket แล้ว send กลับ
  wss.on('connection', (socket) => {
    socket.on('message', (data) => socket.send(String(data)));
  });

  return new Promise((resolve, reject) => {
    wss.once('listening', () => resolve(wss));
    wss.once('error', reject);
  });
}

@Module({})
export default class Lesson05Module implements OnModuleInit, OnModuleDestroy {
  private wss: WebSocketServer | null = null;

  async onModuleInit() {
    this.wss = await startEchoServer(Number(process.env.LESSON_05_PORT ?? 3105));
  }

  async onModuleDestroy() {
    const wss = this.wss;
    if (!wss) return;
    for (const client of wss.clients) client.terminate();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    this.wss = null;
  }
}
