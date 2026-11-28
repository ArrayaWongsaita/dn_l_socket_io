import type { Notice, Stats } from './server.ts';

// บท 01: HTTP กับ polling (ฝั่ง client)
//
// ฝึก: fetch แบบ GET และ POST, setInterval, clearInterval
//
// HTTP ทำงานแบบ "ถาม 1 ครั้ง ตอบ 1 ครั้ง" (request/response): browser ถาม server ตอบ แล้วจบ
// ถ้าอยากรู้ทันทีที่มีอะไรใหม่ browser ก็ต้องถามซ้ำทุกๆ กี่วินาที เรียกว่า polling
// บทนี้เราจะทำ polling เอง แล้วดูว่ามันเปลือง request แค่ไหน และของใหม่มาช้าแค่ไหน
// (บท 02 จะใช้ WebSocket ซึ่ง server ส่งหา browser เองได้)
//
// ตัวอย่าง: ขอสถิติจาก server ด้วย GET (ฟังก์ชันนี้เขียนเสร็จแล้ว ใช้เป็นแบบให้ข้อ 1)
//   const response = await fetch(`${baseUrl}/lesson01/stats`);
//   return response.json();
export async function fetchStats(baseUrl: string): Promise<Stats> {
  const response = await fetch(`${baseUrl}/lesson01/stats`);
  return response.json();
}

// ข้อ 1: ขอประกาศล่าสุดจาก server แล้วคืนค่าเป็น { text, version }
// แนวทาง: ทำแบบเดียวกับ fetchStats ด้านบน แต่ใช้ path ของประกาศ (ดูหัวไฟล์ server.ts)
export async function fetchNotice(baseUrl: string): Promise<Notice> {
  const response = await fetch(`${baseUrl}/lesson01/notice`);
  return response.json();
}

// ข้อ 2: ส่งประกาศใหม่ไปที่ server แล้วคืนค่าที่ server ตอบกลับมา
// แนวทาง: fetch รับ option ตัวที่สองเป็น { method, headers, body } ส่ง body เป็น JSON และบอก Content-Type ด้วย
export async function postNotice(baseUrl: string, text: string): Promise<Notice> {
  const response = await fetch(`${baseUrl}/lesson01/notice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return response.json();
}

// ข้อ 3: polling = ถามประกาศซ้ำทุกๆ everyMs มิลลิวินาที
//   - ทุกครั้งที่ได้คำตอบ ให้เรียก onTick(notice, changed)
//     changed เป็น true เมื่อ version ต่างจากครั้งก่อน (ครั้งแรกนับว่าเปลี่ยนเสมอ) และเป็น false เมื่อเหมือนเดิม
//   - คืนฟังก์ชัน stop() ที่เรียกแล้วหยุดถาม
// แนวทาง: setInterval เรียก fetchNotice ซ้ำ จำ version ล่าสุดไว้ในตัวแปรนอก callback และ clearInterval ใน stop
export function startPolling(baseUrl: string, everyMs: number, onTick: (notice: Notice, changed: boolean) => void): () => void {
  let lastVersion: number | null = null;
  const timer = setInterval(async () => {
    const notice = await fetchNotice(baseUrl);
    const changed = notice.version !== lastVersion;
    lastVersion = notice.version;
    onTick(notice, changed);
  }, everyMs);
  return () => clearInterval(timer);
}
