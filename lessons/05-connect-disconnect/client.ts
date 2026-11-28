import type { Socket } from 'socket.io-client';
import type { Status } from './server.ts';

// บท 05: เชื่อมต่อ ตัดการเชื่อมต่อ และ reconnect (ฝั่ง client)
//
// ฝึก: socket.on('connect'), socket.on('disconnect', reason), socket.io.on('reconnect_attempt' / 'reconnect')
//
// socket แจ้ง 'connect' ทุกครั้งที่ต่อติด (ครั้งแรก และทุกครั้งที่ต่อใหม่ได้) และ 'disconnect' พร้อม reason ทุกครั้งที่หลุด
// reason บอกว่าใครตัด: 'io client disconnect' (เราเรียก socket.disconnect() เอง), 'io server disconnect' (server ตัด),
// 'transport close' (สายขาด เช่น server ล่ม) สองแบบแรก socket ไม่ต่อใหม่เอง แบบที่สามมันต่อใหม่เอง
// การต่อใหม่เป็นงานของ Manager (socket.io) ที่อยู่ใต้ socket: event ของการต่อใหม่จึงฟังที่ socket.io ไม่ใช่ที่ socket
//
// ตัวอย่าง: ถาม gateway ด้วย event 'status' ว่าตอนนี้ server เห็นใครต่ออยู่บ้าง (เขียนเสร็จแล้ว)
//   return socket.emitWithAck('status');
export function askStatus(socket: Socket): Promise<Status> {
  return socket.emitWithAck('status');
}

// ข้อ 3: ทุกครั้งที่ socket ต่อติด ให้เรียก report('connect ' + id ของ socket)
//        และทุกครั้งที่หลุด ให้เรียก report('disconnect ' + reason)
// แนวทาง: ฟังสอง event ของ socket ด้วย socket.on; reason มาเป็นค่าแรกของ event หลุด และ socket.id มีค่าเฉพาะตอนต่อติดแล้ว
export function watchStatus(socket: Socket, report: (line: string) => void): void {
  socket.on('connect', () => report(`connect ${socket.id}`));
  socket.on('disconnect', (reason) => report(`disconnect ${reason}`));
}

// ข้อ 4: ทุกครั้งที่ Manager ลองต่อใหม่ ให้เรียก report('reconnect_attempt ' + ครั้งที่)
//        และเมื่อต่อใหม่ได้แล้ว ให้เรียก report('reconnect ' + จำนวนครั้งที่ลอง)
// แนวทาง: Manager ของ socket คือ socket.io (ไม่ใช่ socket เอง); สอง event นี้ส่งตัวเลขมาเป็นค่าแรก
export function watchReconnect(socket: Socket, report: (line: string) => void): void {
  socket.io.on('reconnect_attempt', (attempt) => report(`reconnect_attempt ${attempt}`));
  socket.io.on('reconnect', (attempt) => report(`reconnect ${attempt}`));
}
