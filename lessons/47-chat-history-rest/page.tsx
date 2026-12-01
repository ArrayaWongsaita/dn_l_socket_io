"use client";

import { useState } from "react";
import { API_URL } from "@/lib/config";
import { useLesson, type Message } from "./client.ts";

// บท 47: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ขอประวัติทาง REST: กดปุ่มแล้วรอ response กลับมา ไม่มี socket ทำงานเบื้องหลัง
export default function ChatHistoryRestLesson() {
  const { history, count } = useLesson();
  const [room, setRoom] = useState("general");
  const [limit, setLimit] = useState("20");
  const [messages, setMessages] = useState<Message[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [error, setError] = useState("");
  const button = "rounded bg-indigo-600 px-3 py-1 text-white";
  const input = "rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">47. ขอประวัติทาง REST</h1>
      <p>ประวัติขอทาง HTTP ธรรมดา: GET /lesson47/rooms/ชื่อห้อง/messages?limit=จำนวน (บทนี้ไม่มี socket)</p>
      <div className="flex flex-wrap gap-2">
        <input value={room} onChange={(event) => setRoom(event.target.value)} placeholder="ชื่อห้อง" className={input} />
        <input value={limit} onChange={(event) => setLimit(event.target.value)} placeholder="limit" className={input} />
        <button
          type="button"
          className={button}
          onClick={() => void count(API_URL, room).then(setTotal, (reason: unknown) => setError(String(reason)))}
        >
          นับในฐานข้อมูล (count)
        </button>
        <button
          type="button"
          className={button}
          onClick={() => void history(API_URL, room, Number(limit)).then(setMessages, (reason: unknown) => setError(String(reason)))}
        >
          ขอประวัติ (messages)
        </button>
      </div>
      <p role="status">ข้อความในห้อง: {total ?? "ยังไม่ได้นับ"}</p>
      {error ? <p role="status">ผิดพลาด: {error}</p> : null}
      <p role="status">ประวัติที่ได้: {messages.length} ข้อความ (ขึ้นเมื่อทำข้อ 1 แล้ว)</p>
      <ul className="space-y-1">
        {messages.map((message) => (
          <li key={message.id} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
            #{message.id} {message.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
