import { Injectable, Logger, Module, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessageBody, SubscribeMessage, WebSocketGateway, WsException } from '@nestjs/websockets';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

// บท 10: ข้อมูลผิดและ error (ฝั่ง server)
//
// ฝึก: DTO + class-validator (@IsString, @IsNotEmpty, @MaxLength), ValidationPipe, WsException
//
// บท 07 ตรวจ body เองใน store.add บทนี้ให้ Nest ตรวจให้: เขียน class (DTO) ที่ติด decorator บอกกฎของแต่ละ field
// ValidationPipe อ่านกฎจาก DTO แล้วตรวจ body ก่อนเข้า handler: ผิดกฎเมื่อไร handler ไม่ถูกเรียกเลย
// กฎที่ decorator ตรวจไม่ได้ (เช่น ห้ามโน้ตซ้ำ) handler ตรวจเองแล้วโยน new WsException('ข้อความ')
// ไม่ว่าผิดแบบไหน client ไม่ได้ ack แต่ได้ event 'exception' แทน: { status: 'error', message, cause }
//
// ตัวอย่าง: LikeNoteDto ให้ id เป็นเลขจำนวนเต็มตั้งแต่ 1 ขึ้นไป แล้ว handler 'note:like' รับ body เป็น LikeNoteDto (เขียนเสร็จแล้ว)
//   export class LikeNoteDto { @IsInt() @Min(1) id!: number; }
//   @SubscribeMessage('note:like') likeNote(@MessageBody() body: LikeNoteDto) { return { note: this.store.like(body.id) }; }

export type Note = { id: number; text: string; likes: number };

export class LikeNoteDto {
  @IsInt()
  @Min(1)
  id!: number;
}

// ข้อ 1: ให้ CreateNoteDto ตรวจ field text ว่าเป็น string, ไม่ใช่ '' และยาวไม่เกิน 100 ตัวอักษร
// แนวทาง: ติด decorator ของ class-validator ที่ field text ทีละกฎ แบบ LikeNoteDto ด้านบน (import เพิ่มจาก 'class-validator')
export class CreateNoteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  text!: string;
}

// ที่เก็บโน้ตของบทนี้ (provider ตัวเดียวที่ gateway และ check ใช้ร่วมกัน)
@Injectable()
export class NoteStore {
  private readonly logger = new Logger('Lesson10');
  notes: Note[] = [];
  private nextId = 1;

  constructor() {
    this.reset();
  }

  // ไม่ตรวจ text เลย: ValidationPipe ตรวจให้ก่อนถึงตรงนี้แล้ว
  add(text: string): Note {
    const note = { id: this.nextId++, text, likes: 0 };
    this.notes.push(note);
    this.logger.log(`โน้ตใหม่ #${note.id}: ${JSON.stringify(text)}`);
    return note;
  }

  like(id: number): Note | null {
    const note = this.notes.find((n) => n.id === id) ?? null;
    if (note) note.likes++;
    return note;
  }

  reset(): void {
    this.notes = [{ id: 1, text: 'โน้ตแรก (server ใส่ไว้ให้)', likes: 0 }];
    this.nextId = 2;
  }
}

// ValidationPipe แบบเดิมๆ โยน BadRequestException (error ของ HTTP)
// gateway ไม่รู้จัก จึงส่งไปแค่ 'Internal server error'
// exceptionFactory เปลี่ยนรายการที่ผิดให้เป็น WsException ที่มีข้อความบอกว่าผิดกฎข้อไหน
const wsValidation = new ValidationPipe({
  exceptionFactory: (errors) => {
    const broken = errors.flatMap((error) => Object.values(error.constraints ?? {}));
    return new WsException(broken.join(', ')); // เช่น 'text should not be empty'
  },
});

@WebSocketGateway({
  namespace: 'lesson10',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
@UsePipes(wsValidation) // ตรวจ body ของทุก handler ใน gateway นี้ ตาม DTO ที่ handler นั้นรับ
export class Lesson10Gateway {
  constructor(private readonly store: NoteStore) {}

  @SubscribeMessage('note:list')
  listNotes(): Note[] {
    return this.store.notes;
  }

  @SubscribeMessage('note:like')
  likeNote(@MessageBody() body: LikeNoteDto): { note: Note | null } {
    // ห่อไว้ใน object เพื่อให้ Nest ส่ง ack แม้ไม่พบ id
    return { note: this.store.like(body.id) };
  }

  @SubscribeMessage('note:add')
  addNote(@MessageBody() body: CreateNoteDto): Note {
    this.assertNew(body.text);
    return this.store.add(body.text); // ค่าที่ return คือ ack (บท 09)
  }

  // ข้อ 2: ห้ามโน้ตซ้ำ: ถ้ามีโน้ตที่ข้อความตรงกับ text อยู่แล้ว ให้ client ได้ error ข้อความ 'มีโน้ตนี้แล้ว' (และไม่เก็บโน้ต)
  // แนวทาง: หาใน this.store.notes แล้วโยน exception ชนิดที่ gateway ส่งข้อความถึง client ได้ (addNote เรียก method นี้ก่อนเก็บ)
  assertNew(text: string): void {
    if (this.store.notes.some((note) => note.text === text)) {
      throw new WsException('มีโน้ตนี้แล้ว');
    }
  }
}

@Module({ providers: [NoteStore, Lesson10Gateway] })
export default class Lesson10Module {}
