import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadLessonModules } from './lessons.js';

async function bootstrap() {
  const lessons = await loadLessonModules();
  const app = await NestFactory.create(AppModule.withLessons(lessons));

  // ให้เว็บ Next.js (คนละ origin: พอร์ต 3000) เรียก REST endpoint ของเราได้
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' });

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
