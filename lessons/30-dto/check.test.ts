// check ของบท 30 (ไม่ต้องแก้ไฟล์นี้)
import { expect, it } from 'vitest';
import { exercises } from '../../kit/check.ts';
import { AddSchema, NameSchema } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);

it('ตัวอย่าง: NameSchema ตรวจชื่อที่ไม่ใช่ข้อความได้', () => {
  const result = NameSchema.safeParse({ name: 5 });
  console.log(`NameSchema ตรวจ 5 ได้: ${result.success ? 0 : result.error.issues.length} error`);
  console.log(`ข้อความ: ${result.success ? '-' : result.error.issues[0]?.message}`);
  expect(result.success, '\n→ NameSchema ควรมี z.string() ที่ name').toBe(false);
});

exercise(1, 'AddSchema ตรวจว่า a กับ b เป็นตัวเลข', async () => {
  const wrong = AddSchema.safeParse({ a: 'x', b: 1 });
  expect(wrong.success, '\n→ a ที่เป็น "x" ควรถูกจับว่าผิดกฎ ให้ใส่ z.number() ที่ a').toBe(false);

  const ok = AddSchema.safeParse({ a: 1, b: 2 });
  expect(ok.success, '\n→ เลขสองตัวควรผ่าน ไม่ควรใช้ z.string() หรือกฎที่เข้มเกินไป').toBe(true);

  const missing = AddSchema.safeParse({ a: 1 });
  expect(missing.success, '\n→ b ที่ไม่ส่งมาควรถูกจับว่าผิดกฎ ให้ใส่ z.number() ที่ b ด้วย').toBe(false);
});
