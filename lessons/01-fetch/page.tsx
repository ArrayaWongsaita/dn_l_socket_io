"use client";

import { API_URL } from "@/lib/config";
import { useLesson } from "./client.ts";

// บท 01: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// กดปุ่มแต่ละครั้ง = ถาม server หนึ่งครั้ง ได้คำตอบหนึ่งครั้ง server ไม่ส่งอะไรมาเองถ้าไม่ได้กด
export default function FetchLesson() {
  const { greeting, time, loadGreeting, loadTime } = useLesson();
  const button = "rounded bg-indigo-600 px-3 py-1 text-white";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">01. HTTP ถามหนึ่งครั้ง ตอบหนึ่งครั้ง</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          คำทักทาย: <strong>{greeting}</strong>
        </p>
        <p>
          เวลาของ server: <strong>{time}</strong> (ขึ้นเมื่อทำข้อ 1 แล้ว)
        </p>
        <div className="flex gap-2">
          <button onClick={() => loadGreeting(API_URL)} className={button}>
            ถามคำทักทาย
          </button>
          <button onClick={() => loadTime(API_URL)} className={button}>
            ถามเวลา
          </button>
        </div>
      </section>
    </div>
  );
}
