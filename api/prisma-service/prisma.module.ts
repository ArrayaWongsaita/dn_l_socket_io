import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.ts';

// @Global: ทุก module ในแอปขอ PrismaService ได้เลยโดยไม่ต้อง import module นี้ซ้ำ
@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
