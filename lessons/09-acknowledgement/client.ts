import type { Socket } from 'socket.io-client';
import { todo } from '../../kit/todo.ts';
import type { AddReply, SquareReply } from './server.ts';

// บท 09: Acknowledgement (ฝั่ง client)
//
// ฝึก: socket.emitWithAck, socket.timeout(ms), ackTimeout
//
// ขอ ack ได้สองแบบ: แบบ callback ใส่ฟังก์ชันเป็นตัวสุดท้ายของ emit แล้ว Socket.IO เรียกมันตอนคำตอบมาถึง
// หรือแบบ Promise: socket.emitWithAck(ชื่อ event, ข้อมูล) คืน Promise ที่ได้ค่าที่ server return (ใช้ await ได้)
// ถ้าสายยังต่ออยู่แต่ server ไม่ตอบ ack (เช่น ลืม return) Promise อาจรอค้าง สายหลุดระหว่างรออาจทำให้ reject ก่อนหมดเวลา
// socket.timeout(ms) ก่อน emitWithAck บอกว่ารอได้นานเท่าไร เกินแล้ว Promise จะ reject (io(url, { ackTimeout }) ตั้งเวลารอให้ทุก emit ที่ขอ ack)
//
// ตัวอย่าง: ถาม 'math:square' แบบ callback (เขียนเสร็จแล้ว)
//   socket.emit('math:square', n, onReply);
export type OnSquare = (reply: SquareReply) => void;
export function squareWithCallback(socket: Socket, n: number, onReply: OnSquare): void {
  socket.emit('math:square', n, onReply);
}

// ข้อ 2: ถาม server ว่า a + b ได้เท่าไร ทาง event 'math:add' แล้วคืนคำตอบที่ server return มา
// แนวทาง: ใช้แบบ Promise (ดูหัวไฟล์) ส่งข้อมูลในรูปที่ gateway ข้อ 1 อ่าน แล้วคืน Promise นั้นออกไปเลย
export function add(socket: Socket, a: number, b: number): Promise<AddReply> {
  // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
  todo(2);
  void socket;
  void a;
  void b;
  return Promise.resolve({ error: '' });
}

// ข้อ 3: ถาม event ชื่อ event พร้อม data แล้วรอคำตอบไม่เกิน timeoutMs
//        ตอบทันก็คืนคำตอบนั้น ไม่ตอบในเวลาให้คืนคำว่า 'timeout' (ห้าม reject ออกไป)
// แนวทาง: ตั้งเวลาด้วย socket.timeout(ms) ก่อนถาม แล้วจับตอนที่ Promise reject ด้วย try/catch (หรือ .catch)
export async function askWithTimeout<T>(socket: Socket, event: string, data: unknown, timeoutMs: number): Promise<T | 'timeout'> {
  // 👉 ลบ todo(3) แล้วเขียนคำตอบแทน
  todo(3);
  void socket;
  void event;
  void data;
  void timeoutMs;
  throw new Error('ยังไม่ได้ทำข้อ 3');
}
