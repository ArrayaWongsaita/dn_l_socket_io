"use client";

import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 04: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ค่าและคำสั่งของ socket อยู่ใน store ท้ายไฟล์ client.ts หน้านี้แค่อ่านค่ามาแสดงและเรียก action
// กด "ต่อ server" แล้วดู transport กับ log: เริ่มที่ polling แล้วเปลี่ยนเป็น websocket
// เปิดสองแท็บ: แต่ละแท็บได้ socket id ของตัวเอง
export default function WhatIsSocketIoLesson() {
  const { socket, id, transports, reply, connect, ask } = useLesson();
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-40";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">04. Socket.IO คืออะไร</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          ที่อยู่: <code>{API_URL}/lesson04</code>
        </p>
        <p>
          socket id: <strong>{id || "- (ยังไม่ต่อ หรือยังไม่ได้ทำข้อ 2 และ 3)"}</strong>
        </p>
        <p>
          transport: <strong>{transports.join(" → ") || "-"}</strong>
        </p>
        <p>
          คำตอบล่าสุด: <strong>{reply}</strong> (ping ตอบได้เมื่อทำข้อ 1 แล้ว)
        </p>
        <div className="flex gap-2">
          <button onClick={() => connect(API_URL)} disabled={socket !== null} className={button}>
            ต่อ server
          </button>
          <button onClick={() => ask("hello")} disabled={!id} className={button}>
            ส่ง hello
          </button>
          <button onClick={() => ask("ping")} disabled={!id} className={button}>
            ส่ง ping
          </button>
        </div>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
