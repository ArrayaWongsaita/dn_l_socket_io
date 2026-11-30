"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";
import type { AddReply } from "./server.ts";

// บท 09: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ใส่ตัวเลขสองตัวแล้วกดถาม: ใน log จะเห็น → math:add แล้วคำตอบ (ack) ของคำถามนั้นตามมา
// ack ไม่ใช่ event ใหม่ จึงไม่ขึ้นใน log เอง หน้านี้เขียนบรรทัด ← ack ... ให้ตอนคำตอบมาถึง
// ปุ่ม math:slow: server ตอบหลัง 1.5 วินาที ลองรอ 1 วินาที (ได้ timeout) กับรอ 3 วินาที (ทัน)
// เปิดสองแท็บแล้วถามพร้อมกัน: แต่ละแท็บได้คำตอบของตัวเองเท่านั้น
export default function AcknowledgementLesson() {
  const { socket, a, b, answer, start, connect, setA, setB, add, squareWithCallback, askWithTimeout } = useLesson();
  const { entries, add: addLog, clear } = useSocketLog(socket);

  useEffect(() => start(API_URL), [start]);
  useEffect(() => {
    if (socket) connect();
  }, [socket, connect]);

  const logRequest = async (event: string, request: () => Promise<unknown>, timeoutMs?: number) => {
    if (!socket?.connected) {
      addLog("system", "ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)");
      return;
    }
    try {
      const reply = await request();
      if (reply === "timeout" && timeoutMs !== undefined) {
        addLog("system", `${event}: timeout หลัง ${timeoutMs} ms`);
      } else {
        addLog("received", `ack ของ ${event}: ${JSON.stringify(reply)}`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const hint = timeoutMs === undefined ? "" : " (ทำข้อ 3 หรือยัง?)";
      addLog("system", `${event}: ${message}${hint}`);
    }
  };

  const askSlow = (timeoutMs: number) => logRequest("math:slow", () =>
    askWithTimeout<AddReply>("math:slow", { a: Number(a), b: Number(b) }, timeoutMs), timeoutMs);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">09. Acknowledgement</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <input value={a} onChange={(e) => setA(e.target.value)} className="w-20 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <span>+</span>
          <input value={b} onChange={(e) => setB(e.target.value)} className="w-20 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => logRequest("math:add", () => add(Number(a), Number(b)))} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ถาม math:add (ข้อ 1-2)
          </button>
          <button onClick={() => logRequest("math:add", () => add(a, Number(b)))} className="rounded border border-indigo-600 px-3 py-1">
            ส่ง a เป็นข้อความ
          </button>
          <button onClick={() => logRequest("math:square", () => squareWithCallback(Number(a)))} className="rounded border border-indigo-600 px-3 py-1">
            ยกกำลังสอง a (callback)
          </button>
          <button onClick={() => askSlow(1000)} className="rounded border border-indigo-600 px-3 py-1">
            math:slow รอ 1 วินาที (ข้อ 3)
          </button>
          <button onClick={() => askSlow(3000)} className="rounded border border-indigo-600 px-3 py-1">
            math:slow รอ 3 วินาที
          </button>
        </div>
        <p>
          คำตอบล่าสุด: <strong>{answer}</strong>
        </p>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
