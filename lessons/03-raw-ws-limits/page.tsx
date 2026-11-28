"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EventLog } from "@/components/event-log";
import { useLog } from "@/lib/log";
import { connectChat, type ChatConnection, type Status } from "./client.ts";
import type { ChatIn, ChatOut } from "./server.ts";

// บท 03: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เปิดสองสามแท็บ: ตั้งชื่อ แล้วพิมพ์คุยกัน log ด้านล่างแสดง JSON ที่วิ่งในสายจริงๆ
// จากนั้นหยุด pnpm dev แล้วเปิดใหม่: แท็บจะหลุดค้างอยู่อย่างนั้นจนกว่าจะกด "ต่อใหม่" เอง
const WS_URL = process.env.NEXT_PUBLIC_LESSON03_WS_URL ?? "ws://localhost:3003";

const statusText: Record<Status, string> = {
  connecting: "กำลังต่อ...",
  open: "ต่ออยู่",
  closed: "หลุดแล้ว (WebSocket ดิบไม่ต่อใหม่เอง)",
};

export default function RawChatLesson() {
  const [status, setStatus] = useState<Status>("connecting");
  const [messages, setMessages] = useState<ChatOut[]>([]);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [attempt, setAttempt] = useState(0);
  const connection = useRef<ChatConnection | null>(null);
  const { entries, add, clear } = useLog();

  useEffect(() => {
    const conn = connectChat(
      WS_URL,
      (message) => {
        add("received", JSON.stringify(message));
        setMessages((old) => [...old, message].slice(-50));
      },
      (next) => {
        setStatus(next);
        add("system", next === "open" ? `ต่อ ${WS_URL} แล้ว` : next === "closed" ? "สายหลุด (ไม่มีใครต่อใหม่ให้)" : "กำลังต่อ...");
      },
    );
    connection.current = conn;
    return () => conn.close();
  }, [attempt, add]);

  const send = useCallback(
    (message: ChatIn) => {
      connection.current?.send(message);
      add("sent", JSON.stringify(message));
    },
    [add],
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">03. ข้อจำกัดของ WebSocket ดิบ</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="flex items-center gap-3">
          สถานะ: <strong className={status === "open" ? "text-green-600" : "text-red-600"}>{statusText[status]}</strong>
          {status === "closed" && (
            <button onClick={() => setAttempt((n) => n + 1)} className="rounded border border-zinc-400 px-2 py-0.5 text-sm">
              ต่อใหม่ (ต้องกดเอง)
            </button>
          )}
        </p>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อเล่น" className="w-40 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={() => send({ type: "nick", name })} className="rounded bg-zinc-600 px-3 py-1 text-white">
            ตั้งชื่อ
          </button>
        </div>
        <ul className="min-h-24 space-y-1 rounded border border-zinc-200 p-2 text-sm dark:border-zinc-700">
          {messages.length === 0 && <li className="text-zinc-500">ยังไม่มีข้อความ</li>}
          {messages.map((m, i) => (
            <li key={i} className={m.type === "chat" ? "" : m.type === "error" ? "text-red-600" : "text-zinc-500"}>
              {m.type === "chat" ? (
                <>
                  <strong>{m.from}:</strong> {m.text}
                </>
              ) : (
                <>• {m.text}</>
              )}
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send({ type: "chat", text });
            setText("");
          }}
          className="flex gap-2"
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="พิมพ์ข้อความถึงทุกคน" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button className="rounded bg-indigo-600 px-3 py-1 text-white">ส่ง</button>
        </form>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
