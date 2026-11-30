// check ของบท 10 (ไม่ต้องแก้ไฟล์นี้)
import { connectTo, exercises, startLesson } from '../../kit/check.ts';
import Lesson10Module from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);

exercise(1, 'ต่อเข้า namespace ของ gateway', async () => {
  const server = await startLesson(Lesson10Module);
  try {
    const socket = await connectTo(server.url, '/lesson10').catch((error: Error) => {
      throw new Error(`\n→ ${error.message}: ติด @WebSocketGateway บน class แล้วหรือยัง และชื่อ namespace เป็น lesson10 ไหม`);
    });
    socket.close();
  } finally {
    await server.close();
  }
});
