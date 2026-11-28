import type { Socket } from 'socket.io-client';
import type { Shout } from './server.ts';

// บท 11: ทุกคน / ทุกคนยกเว้นฉัน (ฝั่ง client)
//
// ฝึก: socket.on, socket.off(ชื่อ event, ตัวฟังตัวเดิม)
//
// shout หนึ่งครั้งมาถึงแท็บได้สามทาง: 'shout:echo' (ถึงคนส่งคนเดียว), 'shout:all' (ถึงทุกคน), 'shout:others' (ทุกคนยกเว้นคนส่ง)
// ฝั่ง client ไม่รู้ว่า server ส่งหาใครบ้าง รู้แค่ชื่อ event ที่มาถึง จึงฟังแยกตามชื่อ
// เลิกฟังด้วย socket.off(ชื่อ, ตัวฟังตัวเดิม): off(ชื่อ) เฉยๆ ลบตัวฟังของคนอื่นที่ฟังชื่อเดียวกันไปด้วย
//
// ตัวอย่าง: ฟัง 'shout:echo' แล้วคืนฟังก์ชันเลิกฟัง (เขียนเสร็จแล้ว)
export function listenEcho(socket: Socket, onShout: (shout: Shout) => void): () => void {
  const onEcho = (shout: Shout) => onShout(shout);
  socket.on('shout:echo', onEcho);
  return () => {
    socket.off('shout:echo', onEcho);
  };
}

// ส่ง 'shout' { text } ไปหา server แบบบท 07 (เขียนเสร็จแล้ว ไม่ใช่โจทย์)
export function sendShout(socket: Socket, text: string): void {
  socket.emit('shout', { text });
}

export type ShoutKind = 'all' | 'others';

// ข้อ 3: ฟังทั้ง 'shout:all' และ 'shout:others' แล้วเรียก onShout(kind, shout) โดย kind บอกว่ามาทาง event ไหน ('all' หรือ 'others')
//        แล้วคืนฟังก์ชันที่เลิกฟังทั้งสอง event (เฉพาะตัวฟังของข้อนี้ ตัวฟังอื่นที่ฟังชื่อเดียวกันต้องยังอยู่)
// แนวทาง: แบบตัวอย่าง listenEcho แต่มีตัวฟังสองตัวที่มีชื่อ เก็บไว้ส่งให้ off ตัวต่อตัว
export function listenShouts(socket: Socket, onShout: (kind: ShoutKind, shout: Shout) => void): () => void {
  const onAll = (shout: Shout) => onShout('all', shout);
  const onOthers = (shout: Shout) => onShout('others', shout);
  socket.on('shout:all', onAll);
  socket.on('shout:others', onOthers);
  return () => {
    socket.off('shout:all', onAll);
    socket.off('shout:others', onOthers);
  };
}
