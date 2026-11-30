// ตรวจว่าติดตั้งครบ: เปิด Nest + Socket.IO server จิ๋ว แล้วให้ client ถามแล้วได้คำตอบกลับมา
// ผ่านข้อนี้ได้ แปลว่าเครื่องพร้อมเริ่มบท 01
import { Module } from '@nestjs/common';
import { SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import { WebSocket, WebSocketServer } from 'ws';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { connectTo, startLesson } from '../kit/check.ts';

@WebSocketGateway({ namespace: 'setup' })
class SetupGateway {
  @SubscribeMessage('ping')
  ping() {
    return 'pong';
  }
}

@Module({ providers: [SetupGateway] })
class SetupModule {}

let server: Awaited<ReturnType<typeof startLesson>>;
beforeAll(async () => {
  server = await startLesson(SetupModule);
});
afterAll(() => server.close());

it('Nest + Socket.IO: ส่ง ping แล้วได้ pong กลับมา', async () => {
  const socket = await connectTo(server.url, '/setup');
  expect(await socket.emitWithAck('ping')).toBe('pong');
  socket.close();
});

it('ws (WebSocket ดิบ): ส่งข้อความแล้วได้กลับมา', async () => {
  const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  wss.on('connection', (ws) => ws.on('message', (data) => ws.send(String(data))));
  await new Promise((resolve) => wss.once('listening', resolve));
  const port = (wss.address() as { port: number }).port;
  const ws = new WebSocket(`ws://127.0.0.1:${port}`);
  const reply = await new Promise<string>((resolve) => {
    ws.on('open', () => ws.send('hello'));
    ws.on('message', (data) => resolve(String(data)));
  });
  expect(reply).toBe('hello');
  ws.close();
  wss.close();
});

it('Prisma client ถูกสร้างแล้ว (pnpm install รัน prisma generate ให้)', async () => {
  const { PrismaService } = await import('../api/prisma-service/prisma.service.ts');
  expect(typeof PrismaService).toBe('function');
});
