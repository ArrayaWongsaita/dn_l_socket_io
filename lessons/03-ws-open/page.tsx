"use client";

import { useLesson } from "./client.ts";

// บท 03: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// กด "ต่อ" แล้วรอสักครู่: สายใช้เวลาเปิด แล้วสถานะจะเปลี่ยนจาก CONNECTING เป็น OPEN
const WS_URL = "ws://localhost:3103";

export default function WsOpenLesson() {
  const { status, connect, close } = useLesson();
  const button = "rounded bg-indigo-600 px-3 py-1 text-white";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">03. WebSocket ต่อและรอให้สายเปิด</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          สถานะสาย: <strong>{status}</strong>
        </p>
        <div className="flex gap-2">
          <button onClick={() => connect(WS_URL)} className={button}>
            ต่อ
          </button>
          <button onClick={close} className={button}>
            ปิด
          </button>
        </div>
      </section>
    </div>
  );
}
