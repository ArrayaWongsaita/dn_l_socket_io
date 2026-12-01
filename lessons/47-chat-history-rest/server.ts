// บท 47: ขอประวัติทาง REST (ฝั่ง server)
// ฝึก: prisma.message.findMany
// ให้มาแล้ว: @Get @Param @Query (REST ของ NestJS ที่รู้อยู่แล้ว) และ prisma.message.create (บท 46)
// ประวัติขอทาง HTTP ธรรมดา: GET /lesson47/rooms/<ชื่อห้อง>/messages?limit=<จำนวน>
// findMany อ่านหลายแถวจากตาราง Message พร้อม where (ห้องไหน) orderBy (เรียงอย่างไร) และ take (กี่แถว)
// ตัวอย่าง: GET /lesson47/rooms/:room/count นับข้อความในห้อง

import { Controller, Get, Module, Param, Query } from '@nestjs/common';
import { PrismaModule } from '../../api/prisma-service/prisma.module.ts';
import { PrismaService } from '../../api/prisma-service/prisma.service.ts';

@Controller('lesson47')
export class RoomsController {
  constructor(private readonly prisma: PrismaService) {}

  // ตัวอย่าง: นับข้อความในห้องจากตาราง Message
  @Get('rooms/:room/count')
  count(@Param('room') room: string) {
    return this.prisma.message.count({ where: { room: { name: room } } });
  }

  @Get('rooms/:room/messages')
  history(@Param('room') room: string, @Query('limit') limit?: string) {
    // ข้อ 1: คืนข้อความล่าสุดของห้อง room จำนวน limit แถว (ไม่บอก limit = 20) เรียงใหม่ไปเก่า
    // แนวทาง: findMany รับ where กับ orderBy กับ take
    return this.prisma.message.findMany({
      where: { room: { name: room } },
      orderBy: { id: 'desc' },
      take: Number(limit ?? 20),
    });
  }
}

@Module({ imports: [PrismaModule], controllers: [RoomsController] })
export default class Lesson47Module {}
