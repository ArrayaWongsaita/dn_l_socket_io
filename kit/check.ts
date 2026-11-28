// เครื่องมือที่ check ของทุกบทใช้ร่วมกัน (ผู้เรียนไม่ต้องแก้ไฟล์นี้)
import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { io, type Socket } from 'socket.io-client';
import { it } from 'vitest';

// ข้อ N ยังไม่ได้ทำ ถ้าไฟล์โจทย์ของบทยังมีบรรทัดที่ขึ้นต้นด้วย todo(N) อยู่ (คอมเมนต์ที่พูดถึง todo(N) ไม่นับ)
function pending(files: string[], exercise: number): boolean {
  const mark = new RegExp(`^\\s*todo\\(\\s*${exercise}\\s*\\)`, 'm');
  return files.some((file) => mark.test(readFileSync(file, 'utf8')));
}

// exercises(import.meta.url, ['client.ts']) คืนฟังก์ชัน exercise(N, ชื่อ, check)
// ที่ข้ามข้อที่ยังมี todo(N) อยู่ (ขึ้นว่า skipped พร้อมชื่อข้อ) และรันข้อที่ทำแล้ว
export function exercises(checkFileUrl: string, exerciseFiles: string[]) {
  const folder = dirname(fileURLToPath(checkFileUrl));
  const files = exerciseFiles.map((name) => join(folder, name));
  return (n: number, name: string, check: () => Promise<void> | void) => {
    const title = `ข้อ ${n}: ${name}`;
    if (pending(files, n)) it.skip(`${title} (ยังไม่ได้ทำ: ลบ todo(${n}) แล้วเขียนคำตอบ)`, check);
    else it(title, check);
  };
}

// เปิด Nest app ที่มีแค่ module ของบทนี้ บนพอร์ตว่าง แล้วคืน url ไว้ให้ client ต่อ
export async function startLesson(module: Type<unknown>) {
  const moduleRef = await Test.createTestingModule({ imports: [module] }).compile();
  const app: INestApplication = moduleRef.createNestApplication({ logger: false });
  app.enableCors();
  await app.listen(0, '127.0.0.1');
  const url = (await app.getUrl()).replace('[::1]', '127.0.0.1');
  return { app, url, close: () => app.close() };
}

// ต่อ socket.io client เข้า namespace หนึ่ง; setup รันก่อนเริ่มต่อ จึงไม่พลาด event ที่ server ส่งมาทันที
export function connectTo(url: string, namespace: string, setup?: (socket: Socket) => void, auth?: object): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(url + namespace, { forceNew: true, transports: ['websocket'], autoConnect: false, reconnection: false, auth });
    setup?.(socket);
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', (error) => {
      socket.close();
      reject(error);
    });
    socket.connect();
  });
}

// รอ event หนึ่งครั้ง; ถ้าไม่มาภายในเวลาที่กำหนด จะ fail พร้อมบอกว่ารอ event อะไรอยู่
export function waitFor<T = unknown>(socket: Socket, event: string, timeoutMs = 1000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`รอ event "${event}" นานเกิน ${timeoutMs} ms แต่ไม่มีมา`)), timeoutMs);
    socket.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

// เก็บทุก event ชื่อนี้ที่ socket ได้รับ ไว้ตรวจว่าใครได้อะไร (หรือไม่ได้อะไรเลย)
export function collect<T = unknown>(socket: Socket, event: string): T[] {
  const received: T[] = [];
  socket.on(event, (data: T) => received.push(data));
  return received;
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
