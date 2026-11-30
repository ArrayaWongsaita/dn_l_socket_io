import { Body, Controller, Get, Module, Post } from '@nestjs/common';

const board = {
  notice: { text: 'ยินดีต้อนรับสู่กระดานประกาศ', version: 0 },
  requests: 0,
};

@Controller('lesson02')
class Lesson02Controller {
  @Get('notice')
  getNotice() {
    board.requests += 1;
    return board.notice;
  }

  @Post('notice')
  writeNotice(@Body('text') text: string) {
    board.notice = { text, version: board.notice.version + 1 };
    return board.notice;
  }

  @Get('stats')
  getStats() {
    return { requests: board.requests };
  }
}

@Module({ controllers: [Lesson02Controller] })
export default class Lesson02Module {}
