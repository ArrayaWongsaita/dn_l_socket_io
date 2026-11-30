"use client";

import { useState } from "react";
import { useLesson } from "./client.ts";

// บท 06: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ต่อแล้วพิมพ์ข้อความ: server ตอบกลับมาเป็น JSON string ที่ client แปลงเป็น object
const WS_URL = "ws://localhost:3106";

export default function WsJsonLesson() {
  const { status, messages, connect, sendChat, close } = useLesson();
  const [text, setText] = useState("");
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";
  const open = status.includes("OPEN");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">06. ข้อความในสายเป็นแค่ string</h1>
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
            sendChat(text);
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
        <ul className="space-y-1">
          {messages.map((message, index) => (
            <li key={index}>
              <span className="text-xs text-zinc-500">[{message.type}]</span> {message.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
