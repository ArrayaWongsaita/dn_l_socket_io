import type { Socket } from 'socket.io-client';
import type { Note } from './server.ts';

// บท 10: ข้อมูลผิดและ error (ฝั่ง client)
//
// ฝึก: emit พร้อม ack (บท 09) คู่กับการฟัง event 'exception'
//
// ส่งอะไรผิดกฎไป server ไม่ตอบ ack เลย: Nest ส่ง event 'exception' มาแทน หน้าตา { status: 'error', message, cause }
// cause.pattern บอกชื่อ event จึงให้มี note:add รอทีละหนึ่งรายการต่อ socket ตอนใช้หน้านี้
// จึงต้องฟังทั้งสองทาง: ack = สำเร็จ, 'exception' = ผิด แล้วเลิกฟังเมื่อได้คำตอบแล้ว
//
// ตัวอย่าง: กดถูกใจโน้ต id หนึ่ง แล้วรอ ack แค่ทางเดียว (เขียนเสร็จแล้ว: ส่ง id ผิดกฎเมื่อไร จะได้ error ว่าหมดเวลา)
//   const reply = await socket.timeout(1000).emitWithAck('note:like', { id });
//   return reply.note;

// สิ่งที่ server ส่งมาทาง event 'exception'
export type WsError = { status: 'error'; message: string; cause?: { pattern: string; data?: unknown } };
// ผลของการเพิ่มโน้ต: สำเร็จได้โน้ต ไม่สำเร็จได้ข้อความจาก server
export type AddResult = { ok: true; note: Note } | { ok: false; message: string };

export async function likeNote(socket: Socket, id: unknown): Promise<Note | null> {
  const reply: { note: Note | null } = await socket.timeout(1000).emitWithAck('note:like', { id });
  return reply.note;
}

// รายการโน้ตทั้งหมด (ack ธรรมดาแบบบท 09 ไม่ใช่โจทย์)
export function listNotes(socket: Socket): Promise<Note[]> {
  return socket.timeout(2000).emitWithAck('note:list');
}

export const ADD_TIMEOUT_MS = 1000;

// ข้อ 3: ส่ง 'note:add' พร้อม { text } แล้วคืน { ok: true, note } เมื่อได้ ack หรือ { ok: false, message } เมื่อได้ exception ของ note:add หรือรอ ack ไม่สำเร็จ
// แนวทาง: ฟัง exception ก่อนส่ง แล้วใช้ emitWithAck กับ timeout แบบบท 09 ทั้งสำเร็จ ผิดกฎ หรือ reject ต้องถอดตัวฟังเดิม
export function addNote(socket: Socket, text: string): Promise<AddResult> {
  return new Promise((resolve) => {
    const finish = (result: AddResult) => {
      socket.off('exception', onException);
      resolve(result);
    };
    const onException = (error: WsError) => {
      if (error.cause?.pattern === 'note:add') finish({ ok: false, message: error.message });
    };
    socket.on('exception', onException);
    socket.timeout(ADD_TIMEOUT_MS).emitWithAck('note:add', { text }).then(
      (note: Note) => finish({ ok: true, note }),
      (error: Error) => finish({ ok: false, message: error.message }),
    );
  });
}
