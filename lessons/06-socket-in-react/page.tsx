"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 06: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ตอน pnpm dev React Strict Mode จะ mount → cleanup → mount หน้านี้อีกรอบ
// ถ้าข้อ 1-3 ถูก: ข้อความ welcome ขึ้นครั้งเดียว และกดถามจำนวนสายแล้วได้ 1 ต่อหนึ่งแท็บ
// เปิดแท็บที่สองแล้วกดถามอีกครั้ง: ได้ 2 (หนึ่งสายต่อหนึ่งแท็บ)
export default function SocketInReactLesson() {
  const { socket, connected, welcomes, askOnline } = useLesson();
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => useLesson.getState().start(API_URL), []);
  // รอให้ useSocketLog ฟัง socket ตัวนี้ก่อนเปิดสาย
  useEffect(() => {
    if (socket) useLesson.getState().connect();
  }, [socket]);

  const ask = async () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server (ทำข้อ 1-3 หรือยัง?)");
      return;
    }
    const count = await askOnline();
    add("received", `ตอนนี้ต่ออยู่ ${count} สาย`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">06. Socket ใน React</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          ที่อยู่: <code>{API_URL}/lesson06</code>
        </p>
        <p>
          สถานะ: <strong>{connected ? "ต่ออยู่" : "ยังไม่ต่อ"}</strong>
        </p>
        <p>
          welcome ที่ได้: <strong>{welcomes.length} ครั้ง</strong> {welcomes.length > 1 ? "(ซ้ำ: cleanup ถอด listener ครบหรือยัง?)" : ""}
        </p>
        <button onClick={ask} className="rounded bg-indigo-600 px-3 py-1 text-white">
          ถาม server ว่าต่ออยู่กี่สาย
        </button>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
