"use client";

import { useState } from "react";
import { useLesson } from "./client.ts";

// บท 04: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// กด "ต่อ" แล้วพิมพ์ข้อความ: server เป็น echo ส่งอะไรไปก็ได้ข้อความเดิมกลับมา
const WS_URL = "ws://localhost:3104";

export default function WsSendLesson() {
  const { status, messages, connect, send, close } = useLesson();
  const [text, setText] = useState("");
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";
  const open = status.includes("OPEN");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">04. WebSocket ส่งและรับข้อความ</h1>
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
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send(text);
            setText("");
          }}
        >
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="พิมพ์ข้อความ"
            className="flex-1 rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700 dark:bg-zinc-800"
          />
          <button type="submit" disabled={!open} className={button}>
            ส่ง
          </button>
        </form>
        <ul className="list-disc pl-5">
          {messages.map((message, index) => (
            <li key={index}>{message}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
