import { Logger, Module } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';

// บท 09: Acknowledgement (ฝั่ง server)
//
// ฝึก: return ค่าจาก method ที่ติด @SubscribeMessage (ค่านั้นคือ ack)
//
// บท 08 ถ้า server อยากตอบ ต้อง emit อีก event หนึ่งกลับไป แล้ว client ต้อง on รอ event นั้นแยกต่างหาก
// acknowledgement (ack) คือ "คำตอบของคำถามนั้น": ค่าที่ method return Nest ส่งกลับไปให้คนถามคนเดียว
// แนบไปกับคำถามข้อนั้นเลย ไม่ต้องตั้งชื่อ event คำตอบ และไม่ปนกับคำถามข้ออื่น
// ข้อมูลผิดก็ยังควรตอบ: return { error } ดีกว่าเงียบ (ถ้า return undefined Nest จะไม่ตอบอะไรเลย คนถามรอเก้อ)
//
// ตัวอย่าง: event 'math:square' รับตัวเลขหนึ่งตัว แล้ว return ผลยกกำลังสองเป็น ack (เขียนเสร็จแล้ว)
//   @SubscribeMessage('math:square')
//   square(@MessageBody() n: unknown): SquareReply {
//     if (typeof n !== 'number') return { error: 'ต้องส่งตัวเลขมาหนึ่งตัว' };
//     return { result: n * n };
//   }

export type SquareReply = { result: number } | { error: string };
export type AddReply = { sum: number } | { error: string };

// math:slow ตอบช้าเท่านี้ (ไว้ลองว่า client รอได้นานแค่ไหน: ข้อ 3)
export const SLOW_MS = 1500;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@WebSocketGateway({
  namespace: 'lesson09',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson09Gateway {
  private readonly logger = new Logger('Lesson09');

  @SubscribeMessage('math:square')
  square(@MessageBody() n: unknown): SquareReply {
    if (typeof n !== 'number') return { error: 'ต้องส่งตัวเลขมาหนึ่งตัว' };
    return { result: n * n };
  }

  // ข้อ 1: ให้ method นี้รับ event 'math:add' พร้อมข้อมูล { a, b } แล้ว return { sum: a + b } เป็น ack
  //        ถ้า body ไม่ใช่ object หรือ a, b ไม่ใช่ number ทั้งคู่ ให้ return { error: '<ข้อความภาษาไทย>' } แทน
  // แนวทาง: ทำแบบ square ด้านบน (decorator สองตัว ตรวจชนิดก่อนใช้) แต่ข้อมูลเป็น object ที่มีสอง field ให้ตรวจทั้งคู่
  @SubscribeMessage('math:add')
  add(@MessageBody() body: unknown): AddReply {
    const { a, b } = typeof body === 'object' && body !== null ? (body as { a?: unknown; b?: unknown }) : {};
    if (typeof a !== 'number' || typeof b !== 'number') return { error: 'a และ b ต้องเป็นตัวเลขทั้งคู่' };
    return { sum: a + b };
  }

  // บวกเลขเหมือน math:add แต่รอ SLOW_MS ก่อนตอบ (เขียนเสร็จแล้ว): method ที่ async ก็ได้ Nest รอ Promise ให้แล้วค่อยตอบ
  @SubscribeMessage('math:slow')
  async slowAdd(@MessageBody() body: unknown): Promise<AddReply> {
    this.logger.log(`math:slow: รอ ${SLOW_MS} ms ก่อนตอบ`);
    await wait(SLOW_MS);
    return this.add(body);
  }
}

@Module({ providers: [Lesson09Gateway] })
export default class Lesson09Module {}
