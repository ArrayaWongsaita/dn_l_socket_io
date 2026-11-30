import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Logger, type Type } from '@nestjs/common';

// หา module ของทุกบทเอง: ทุกโฟลเดอร์ lessons/NN-ชื่อบท/ ที่มี server.ts
// และ server.ts นั้น export default เป็น Nest module
// บทที่โหลดไม่ขึ้น (เช่นเขียนผิดจน error ตอนเริ่ม) จะถูกข้ามพร้อมข้อความเตือน บทอื่นจึงยังใช้ได้
export async function loadLessonModules(): Promise<Type<unknown>[]> {
  const logger = new Logger('Lessons');
  const lessonsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'lessons');
  if (!existsSync(lessonsDir)) return [];
  const modules: Type<unknown>[] = [];
  for (const folder of readdirSync(lessonsDir).sort()) {
    const file = join(lessonsDir, folder, 'server.js');
    if (!existsSync(file)) continue;
    try {
      const loaded = await import(pathToFileURL(file).href);
      if (typeof loaded.default === 'function') modules.push(loaded.default);
      else logger.warn(`${folder}: server.ts ไม่ได้ export default module`);
    } catch (error) {
      logger.error(`${folder}: โหลดไม่ได้ (${(error as Error).message}) ข้ามบทนี้ไปก่อน`);
    }
  }
  logger.log(`โหลด ${modules.length} บท`);
  return modules;
}
