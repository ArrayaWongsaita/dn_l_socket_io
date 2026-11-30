// check ของบท 29 (ไม่ต้องแก้ไฟล์นี้)
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { exercises, startLesson } from '../../kit/check.ts';
import { useLesson } from './client.ts';
import Lesson29Module from './server.ts';

const exercise = exercises(import.meta.url, ['client.ts']);
let server: Awaited<ReturnType<typeof startLesson>>;

beforeEach(async () => {
  server = await startLesson(Lesson29Module);
  useLesson.getState().connect(server.url);
  await vi.waitFor(() => {
    expect(useLesson.getState().socket?.connected, '\n→ client ควรต่อเข้า namespace /lesson29').toBe(true);
  }, { timeout: 4000 });
});

afterEach(async () => {
  useLesson.getState().socket?.disconnect();
  useLesson.setState(useLesson.getInitialState(), true);
  await server.close();
});

it('ตัวอย่าง: ping ได้คำตอบ pong', async () => {
  void useLesson.getState().ping();
  await vi.waitFor(() => {
    expect(useLesson.getState().pingReply, '\n→ ping ควรได้ pong ให้รอคำตอบแล้วเก็บใน pingReply').toBe('pong');
  }, { timeout: 4000 });
  console.log('ping ได้:', useLesson.getState().pingReply);
});

exercise(1, 'รอคำตอบ slow ได้ไม่เกิน 200 ms', async () => {
  const { socket, askSlow } = useLesson.getState();
  const events: string[] = [];
  socket!.onAnyOutgoing((event: string) => events.push(event));
  const timeout = vi.spyOn(socket!, 'timeout');
  let rejection: unknown;
  void askSlow().catch((error: unknown) => {
    rejection = error;
  });

  await vi.waitFor(() => {
    expect(events, '\n→ ควรส่ง event ชื่อ slow ให้ตรวจชื่อที่ส่งผ่าน emitWithAck').toContain('slow');
    expect(rejection, '\n→ เมื่อรอเกินเวลา ให้ใช้ try/catch จับ error จาก emitWithAck ใน askSlow').toBeUndefined();
    expect(
      useLesson.getState().result,
      `\n→ result ควรเป็น "หมดเวลา" แต่ได้ "${useLesson.getState().result}" ถ้าได้ "ช้า" แปลว่ายังรอได้นานเกิน 200 ms ให้ใส่ timeout`,
    ).toBe('หมดเวลา');
    expect(timeout, '\n→ ใช้ socket.timeout กำหนดเวลารอเป็น 200 ms').toHaveBeenCalledWith(200);
  }, { timeout: 4000 });
});
