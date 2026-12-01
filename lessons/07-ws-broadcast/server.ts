import { Module, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { WebSocket, WebSocketServer } from 'ws';
import { todo } from '../../kit/todo.ts';

// บท 07: ส่งหาทุกคนด้วยการวนลูปเอง (ฝั่ง server)
//
// ฝึก: wss.clients, readyState OPEN
//
// wss.clients คือชุดของสายที่ต่ออยู่กับ server นี้
// จะส่งหาทุกคนต้องวนทุกสายในชุด แล้วส่งเฉพาะสายที่ readyState เป็น OPEN
// สายที่กำลังปิดยังอยู่ในชุดชั่วครู่: ส่งไปจะ throw ทั้งที่ข้อความถึงคนอื่นแล้ว

let openCount = 0; // จำนวนสายที่เปิดอยู่ตอนมีคนต่อเข้ามา (ไว้ให้ check อ่าน)
export const lastOpenCount = () => openCount;

export function startChatServer(port: number): Promise<WebSocketServer> {
  const wss = new WebSocketServer({ port });

  wss.on('connection', (socket) => {
    // ตัวอย่าง: นับสายที่ยังเปิดอยู่ด้วย wss.clients กับ readyState (เขียนเสร็จแล้ว)
    openCount = [...wss.clients].filter((client) => client.readyState === WebSocket.OPEN).length;

    socket.on('message', (data) => {
      const message = JSON.parse(String(data)) as { type: string; text: string };
      const text = JSON.stringify({ type: message.type, text: message.text, at: Date.now() });

      // ข้อ 1: ส่งข้อความ JSON นี้ให้ทุกสายใน wss.clients ที่ยังเปิดอยู่ (รวมคนส่ง)
      // แนวทาง: wss.clients คือกลุ่มสายที่ต่ออยู่; วนส่งให้ทุกคนที่ยังเปิด
      // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
      todo(1);
      socket.send(text); // แบบเดิมของบท 06: ตอบกลับหาคนส่งคนเดียว
    });
  });

  return new Promise((resolve, reject) => {
    wss.once('listening', () => resolve(wss));
    wss.once('error', reject);
  });
}

@Module({})
export default class Lesson07Module implements OnModuleInit, OnModuleDestroy {
  private wss: WebSocketServer | null = null;

  async onModuleInit() {
    this.wss = await startChatServer(Number(process.env.LESSON_07_PORT ?? 3107));
  }

  async onModuleDestroy() {
    const wss = this.wss;
    if (!wss) return;
    for (const client of wss.clients) client.terminate();
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    this.wss = null;
  }
}
