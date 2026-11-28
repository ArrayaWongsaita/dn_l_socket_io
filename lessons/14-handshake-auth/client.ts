import { io, type Socket } from 'socket.io-client';
import type { User } from './server.ts';

// บท 14: ระบุตัวตนตอน handshake (ฝั่ง client)
//
// ฝึก: io(url, { auth: { token } }), 'connect', 'connect_error' (err.message)
//
// token ไปกับ handshake ตอนต่อ ใส่ไว้ในตัวเลือก auth ของ io() (ไม่ใช่ใน url แบบ ?token=... ที่ไปค้างใน log และประวัติ browser)
// ถ้า middleware ของ server ไม่ให้ผ่าน จะไม่มี 'connect' แต่ได้ 'connect_error' แทน และ err.message คือข้อความที่ server ส่งมา
// พอต่อติดแล้ว ถาม server ได้ว่ารู้จักเราเป็นใคร: server เป็นคนตัดสิน ไม่ใช่ client
//
// ตัวอย่าง: ถาม server ว่าเราเป็นใคร ด้วย ack แบบบท 09 (เขียนเสร็จแล้ว)
//   const reply = await socket.timeout(2000).emitWithAck('whoami');   แล้วคืน reply.user

export async function whoAmI(socket: Socket): Promise<User | null> {
  const reply: { user: User | null } = await socket.timeout(2000).emitWithAck('whoami');
  return reply.user;
}

// "ล็อกอิน" ของบทนี้: ชื่อผู้ใช้ → token (ในแอปจริงได้ token จากการล็อกอินผ่าน REST)
export function tokenFor(name: string): string {
  return 'token-' + name.toLowerCase();
}

// ส่ง 'say' { text, from } (เขียนเสร็จแล้ว ไม่ใช่โจทย์) from มีไว้ลองแอบอ้างชื่อคนอื่น: server ต้องไม่เชื่อ
export function sendSay(socket: Socket, text: string, from?: string): void {
  socket.emit('say', { text, from });
}

// ข้อ 3: ต่อ namespace /lesson14 ของ url พร้อม token แล้วคืน socket ที่ต่อติดแล้ว
//        ถ้า server ไม่ให้ต่อ ให้ปิด socket แล้ว reject ด้วย Error ที่มีข้อความเดียวกับของ server
// แนวทาง: io() พร้อมตัวเลือก auth แล้วรอว่า 'connect' หรือ 'connect_error' มาก่อน (แบบ Promise ของบท 10)
export function connectAs(url: string, token: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(url + '/lesson14', { auth: { token } });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (error) => {
      socket.close();
      reject(new Error(error.message));
    });
  });
}
