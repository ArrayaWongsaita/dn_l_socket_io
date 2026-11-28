import { type DynamicModule, Module, type Type } from '@nestjs/common';
import { PrismaModule } from './prisma-service/prisma.module.js';

// module หลักของแอป: รวม Prisma กับ module ของทุกบทที่ loadLessonModules() หาเจอ
@Module({})
export class AppModule {
  static withLessons(lessons: Type<unknown>[]): DynamicModule {
    return { module: AppModule, imports: [PrismaModule, ...lessons] };
  }
}
