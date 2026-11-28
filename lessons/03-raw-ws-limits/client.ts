import type { ChatIn, ChatOut } from './server.ts';

// บท 03: ข้อจำกัดของ WebSocket ดิบ (ฝั่ง client: ไฟล์นี้เขียนไว้ให้แล้ว อ่านอย่างเดียว)
//
// ต่อห้องแชทจิ๋วด้วย WebSocket ของ browser (ตัวเดียวกับบท 02)
// สังเกตงานมือที่ต้องทำเองทั้งสองฝั่ง: JSON.stringify ก่อนส่ง, JSON.parse ทุกครั้งที่ได้รับ
// และเมื่อสายหลุด onclose ถูกเรียกครั้งเดียวแล้วจบ ไม่มีใครต่อใหม่ให้

export type Status = 'connecting' | 'open' | 'closed';
export type ChatConnection = { send: (message: ChatIn) => void; close: () => void };

export function connectChat(url: string, onMessage: (message: ChatOut) => void, onStatus: (status: Status) => void): ChatConnection {
  const socket = new WebSocket(url);
  onStatus('connecting');
  socket.onopen = () => onStatus('open');
  socket.onmessage = (event) => onMessage(JSON.parse(String(event.data)));
  // หลุดแล้วก็จบ: ถ้าอยากต่อใหม่ ต้องเรียก connectChat อีกรอบเอง
  socket.onclose = () => onStatus('closed');
  return {
    send: (message) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    },
    close: () => socket.close(),
  };
}
