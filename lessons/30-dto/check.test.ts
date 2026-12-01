// check ของบท 30 (ไม่ต้องแก้ไฟล์นี้)
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { expect, it } from 'vitest';
import { exercises } from '../../kit/check.ts';
import { AddDto, NameDto } from './server.ts';

const exercise = exercises(import.meta.url, ['server.ts']);

it('ตัวอย่าง: NameDto ตรวจชื่อที่ไม่ใช่ข้อความได้', async () => {
  const errors = await validate(plainToInstance(NameDto, { name: 5 }));
  console.log(`NameDto ตรวจ 5 ได้: ${errors.length} error`);
  expect(errors.length, '\n→ NameDto ควรมี @IsString() ติดบน name').toBe(1);
});

exercise(1, 'AddDto ตรวจว่า a กับ b เป็นตัวเลข', async () => {
  const wrong = await validate(plainToInstance(AddDto, { a: 'x', b: 1 }));
  expect(
    wrong.map((error) => error.property),
    '\n→ a ที่เป็น "x" ควรถูกจับว่าผิดกฎ ให้ติด @IsNumber() บน a',
  ).toContain('a');

  const ok = await validate(plainToInstance(AddDto, { a: 1, b: 2 }));
  expect(ok.length, '\n→ เลขสองตัวควรผ่าน ไม่ควรใช้ @IsString หรือกฎที่เข้มเกินไป').toBe(0);

  const missing = await validate(plainToInstance(AddDto, { a: 1 }));
  expect(
    missing.map((error) => error.property),
    '\n→ b ที่ไม่ส่งมาควรถูกจับว่าผิดกฎ ให้ติด @IsNumber() บน b ด้วย',
  ).toContain('b');
});
