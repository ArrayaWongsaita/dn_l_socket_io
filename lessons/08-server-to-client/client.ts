import type { Socket } from 'socket.io-client';
import type { HelloReply, Welcome } from './server.ts';

// บท 08: Server ส่งหา Client (ฝั่ง client)
//
// ฝึก: socket.on, socket.off (หรือ socket.once)
//
// server ส่ง event มาเมื่อไหร่ก็ได้ ฝั่ง client ต้อง "ฟัง" ไว้ด้วย socket.on(ชื่อ event, ฟังก์ชัน)
// event ที่มาถึงตอนยังไม่มีใครฟังจะหายไปเลย ไม่มีใครเก็บไว้ให้: จึงฟังก่อน แล้วค่อยต่อ (หรือค่อย emit)
// เลิกฟังด้วย socket.off(ชื่อ event, ฟังก์ชันตัวเดิม) ส่วน socket.once ฟังครั้งเดียวแล้วถอดตัวเองออก
//
// ตัวอย่าง: ฟัง 'welcome' แล้วคืนฟังก์ชันไว้เลิกฟัง (เขียนเสร็จแล้ว)
//   socket.on('welcome', onWelcome);   ภายหลัง: socket.off('welcome', onWelcome);
export function listenWelcome(socket: Socket, show: (welcome: Welcome) => void): () => void {
  const onWelcome = (welcome: Welcome) => show(welcome);
  socket.on('welcome', onWelcome);
  return () => {
    socket.off('welcome', onWelcome);
  };
}

// ข้อ 3: ส่ง 'hello' พร้อม { name } แล้วรอ 'hello:reply' ตัวถัดไป บทนี้ถามทีละหนึ่งครั้งต่อ socket
// ถ้าไม่มีคำตอบใน 2 วินาที ให้เลิกฟังตัวรับของคำขอนี้และ reject
// แนวทาง: ติดตัวฟังก่อน emit ใช้ setTimeout จำกัดเวลารอ ทั้งเมื่อได้คำตอบและเมื่อหมดเวลา ให้ off ตัวรับเดิมและเคลียร์ timer
export function sayHello(socket: Socket, name: string): Promise<HelloReply> {
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      socket.off('hello:reply', onReply);
    };
    const onReply = (reply: HelloReply) => {
      stop();
      resolve(reply);
    };
    const timer = setTimeout(() => {
      stop();
      reject(new Error('ไม่ได้ hello:reply ภายใน 2 วินาที'));
    }, 2000);
    socket.on('hello:reply', onReply);
    socket.emit('hello', { name });
  });
}
