// pnpm chapter 01   รัน check ของบท 01 (ชื่อของทุกข้อจะขึ้นมา ข้อที่ยังไม่ทำขึ้นว่า skipped)
// pnpm check        รัน check ของทุกบท แล้วตรวจ type ของทั้งโปรเจกต์
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

const arg = process.argv[2];
const run = (cmd, args) => spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' }).status ?? 1;
const lessons = existsSync('lessons') ? readdirSync('lessons').filter((name) => /^\d\d-/.test(name)).sort() : [];

if (!arg) {
  console.error('ใช้แบบนี้: pnpm chapter 01   (หรือ pnpm check เพื่อรันทุกบท)');
  process.exit(2);
}

if (arg === 'all') {
  const code = run('pnpm', ['exec', 'vitest', 'run', '--reporter=verbose', '--passWithNoTests', 'lessons']);
  process.exit(code || run('pnpm', ['typecheck']));
}

const nn = arg.padStart(2, '0');
const folder = lessons.find((name) => name.startsWith(`${nn}-`));
if (!folder) {
  console.error(`ไม่พบบท ${nn} ในโฟลเดอร์ lessons/`);
  process.exit(1);
}
process.exit(run('pnpm', ['exec', 'vitest', 'run', '--reporter=verbose', `lessons/${folder}/`]));
