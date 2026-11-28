import { defineConfig } from 'vitest/config';

// check ของทุกบทรันด้วย Vitest: ต่อ socket จริงเข้ากับ server จริงที่เปิดบนพอร์ตว่าง (พอร์ต 0)
export default defineConfig({
  oxc: { decorator: { legacy: true, emitDecoratorMetadata: true } },
  test: {
    include: ['lessons/*/check.test.ts', 'setup/*.test.ts'],
    testTimeout: 10_000,
    fileParallelism: false,
  },
});
