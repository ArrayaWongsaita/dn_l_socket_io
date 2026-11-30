"use client";

import { useEffect, useRef, useState } from "react";
import { EventLog } from "@/components/event-log";
import { useLog } from "@/lib/log";
import { useLesson } from "./client.ts";

// บท 02: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// กด "เชื่อมต่อ" แล้วดู readyState เปลี่ยน, ส่งข้อความแล้วดู echo กลับมา, และรอดู tick ที่ server ส่งมาเอง
// socket กับข้อความทั้งหมดอยู่ใน store (client.ts) หน้านี้แค่อ่านค่ามาแสดงและเรียก action
const WS_URL = process.env.NEXT_PUBLIC_LESSON02_WS_URL ?? "ws://localhost:3002";
const STATE_NAMES = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"]; // readyState 0, 1, 2, 3

export default function RawWebSocketLesson() {
  const { readyState, messages, connect, send, disconnect } = useLesson();
  const { entries, add, clear } = useLog();
  const [text, setText] = useState("");
  const logged = useRef(0); // จำนวนข้อความที่เขียนลง log แล้ว
  const before = useRef(readyState); // readyState ก่อนหน้า ไว้รู้ว่าอะไรเปลี่ยน

  // ทุกครั้งที่ store ได้ข้อความใหม่ (ข้อ 1) เพิ่มบรรทัด "ได้รับ" ใน log
  useEffect(() => {
    if (messages.length < logged.current) logged.current = 0; // ต่อใหม่ = store ล้าง messages
    for (const message of messages.slice(logged.current)) add("received", message);
    logged.current = messages.length;
  }, [messages, add]);

  // readyState เปลี่ยน → จดบรรทัด "ระบบ" ว่าเกิดอะไรขึ้นกับการเชื่อมต่อ
  useEffect(() => {
    const previous = before.current;
    before.current = readyState;
    if (previous === readyState) return;
    if (readyState === WebSocket.OPEN) add("system", "ต่อติดแล้ว (handshake ได้ 101 Switching Protocols)");
    if (readyState === WebSocket.CLOSED) add("system", "สายปิดแล้ว (หรือต่อไม่ติด: ตรวจว่า pnpm dev รันอยู่)");
  }, [readyState, add]);

  // ออกจากหน้านี้ = ปิดสาย
  useEffect(() => () => useLesson.getState().socket?.close(), []);

  const onSend = async () => {
    if (!text) return;
    add("sent", text);
    setText("");
    const started = performance.now();
    await send(text);
    add("system", `ได้คำตอบใน ${Math.round(performance.now() - started)} ms`);
  };

  const open = readyState === WebSocket.OPEN;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">02. WebSocket ดิบ</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          readyState: <strong>{readyState} ({STATE_NAMES[readyState]})</strong>
        </p>
        <div className="flex gap-2">
          <button onClick={() => connect(WS_URL)} disabled={readyState !== WebSocket.CLOSED} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-40">
            เชื่อมต่อ
          </button>
          <button onClick={() => disconnect("ผู้ใช้กดปิดสาย")} disabled={!open} className="rounded border border-zinc-400 px-3 py-1 disabled:opacity-40">
            ปิดสาย
          </button>
        </div>
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="พิมพ์ข้อความ" disabled={!open} className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={onSend} disabled={!open || !text} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-40">
            ส่ง
          </button>
        </div>
        <p className="text-sm text-zinc-500">server ส่ง welcome ทันทีที่ต่อติด และส่ง tick เองทุก 5 วินาที โดยไม่มีใครถาม</p>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
