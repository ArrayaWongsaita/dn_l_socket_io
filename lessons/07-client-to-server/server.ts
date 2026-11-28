import { Controller, Get, Injectable, Logger, Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { todo } from '../../kit/todo.ts';

// บท 07: Client ส่งหา Server (ฝั่ง server)
//
// ฝึก: @SubscribeMessage, @MessageBody, @ConnectedSocket
//
// client ส่ง event มาพร้อมข้อมูลได้ เช่น socket.emit('order:add', { item: 'ชาเย็น' })
// ฝั่ง gateway: @SubscribeMessage('ชื่อ event') บอกว่า method ไหนรับ event นั้น
// @MessageBody() หยิบข้อมูลที่ client ส่งมาใส่ parameter ส่วน @ConnectedSocket() หยิบ socket ของคนที่ส่งมา
// ข้อมูลจาก client เชื่อไม่ได้: อาจไม่มีมา หรือเป็นชนิดอื่น NoteStore.add ด้านล่างจึงตรวจก่อนเก็บเสมอ
// บทนี้ server ยังไม่ตอบอะไรกลับ: ดูผลได้ใน terminal ของ API (Logger) และที่ GET /lesson07/notes
//
// ตัวอย่าง: event 'note:clear' ไม่มีข้อมูลมาด้วย จึงไม่ต้องมี parameter (เขียนเสร็จแล้ว)
//   @SubscribeMessage('note:clear')
//   clearNotes(): void { this.store.clear(); }

export type Note = { id: number; text: string };
export type NoteBoard = { notes: Note[]; lastTyping: string | null };

// ที่เก็บโน้ตของบทนี้ (provider ตัวเดียวที่ gateway, controller และ check ใช้ร่วมกัน)
@Injectable()
export class NoteStore {
  private readonly logger = new Logger('Lesson07');
  notes: Note[] = [{ id: 1, text: 'โน้ตแรก (server ใส่ไว้ให้)' }];
  lastTyping: string | null = null;
  private nextId = 2;

  // รับ body อะไรมาก็ได้ แต่เก็บเฉพาะ { text: string } ที่ไม่ว่าง; อย่างอื่นเตือนใน log แล้วไม่เก็บ (server ไม่พัง)
  add(body: unknown): Note | null {
    const isObject = typeof body === 'object' && body !== null;
    const raw = isObject ? (body as { text?: unknown }).text : undefined;
    const text = typeof raw === 'string' ? raw.trim().slice(0, 200) : '';
    if (!text) {
      this.logger.warn(`ไม่เก็บโน้ต: ได้ ${JSON.stringify(body) ?? 'ไม่มี body'}`);
      return null;
    }
    const note = { id: this.nextId++, text };
    this.notes.push(note);
    this.logger.log(`โน้ตใหม่ #${note.id}: "${note.text}"`);
    return note;
  }

  markTyping(socketId: string): void {
    this.lastTyping = socketId;
    this.logger.log(`${socketId} กำลังพิมพ์...`);
  }

  clear(): void {
    this.notes = [];
    this.logger.log('ล้างโน้ตทั้งหมดแล้ว');
  }
}

@WebSocketGateway({
  namespace: 'lesson07',
  cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' },
})
export class Lesson07Gateway {
  constructor(private readonly store: NoteStore) {}

  @SubscribeMessage('note:clear')
  clearNotes(): void {
    this.store.clear();
  }

  // ข้อ 1: ให้ method นี้รับ event 'note:send' แล้วเก็บข้อมูลที่ client ส่งมาด้วย this.store.add
  // แนวทาง: ติด @SubscribeMessage ที่ method และ @MessageBody() หน้า parameter body (ไม่ต้องตรวจ body เอง: store.add ตรวจให้แล้ว)
  saveNote(body: unknown): void {
    // 👉 ลบ todo(1) แล้วเขียนคำตอบแทน
    todo(1);
    void body;
  }

  // ข้อ 2: ให้ method นี้รับ event 'note:typing' (ไม่มีข้อมูลมาด้วย) แล้วจำว่าใครพิมพ์ ด้วย this.store.markTyping(socket id ของคนส่ง)
  // แนวทาง: ขอ socket ของคนที่ส่ง event มาด้วย @ConnectedSocket() หน้า parameter client แล้วอ่าน id ของมัน
  markTyping(client: Socket): void {
    // 👉 ลบ todo(2) แล้วเขียนคำตอบแทน
    todo(2);
    void client;
  }
}

// REST ธรรมดา (แบบบท 01) ไว้ดูว่า server เก็บอะไรไว้แล้วบ้าง: GET /lesson07/notes -> { notes, lastTyping }
@Controller('lesson07')
export class Lesson07Controller {
  constructor(private readonly store: NoteStore) {}

  @Get('notes')
  board(): NoteBoard {
    return { notes: this.store.notes, lastTyping: this.store.lastTyping };
  }
}

@Module({ controllers: [Lesson07Controller], providers: [NoteStore, Lesson07Gateway] })
export default class Lesson07Module {}
