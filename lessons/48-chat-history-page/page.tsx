"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 48: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ประวัติขอทาง REST, ข้อความใหม่มาทาง chat:message; loadHistory รวมสองทางไว้ในรายการเดียว
export default function ChatHistoryPageLesson() {
  const socket = useLesson((state) => state.socket);
  const messages = useLesson((state) => state.messages);
  const [room, setRoom] = useState("general");
  const [text, setText] = useState("hi");
  const [joined, setJoined] = useState("ยังไม่ได้เข้าห้อง");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";
  const input = "rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "dao");
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  const join = () => void useLesson.getState().join(room).then(
    (ack) => setJoined(JSON.stringify(ack)),
    () => setJoined("หมดเวลารอคำตอบ"),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">48. ประวัติรวมกับข้อความสด</h1>
      <p>เข้าห้องก่อน แล้วโหลดประวัติ: ประวัติที่ได้จะต่อหน้าข้อความสดที่มาก่อนหน้า (เปิดสองแท็บด้วยชื่อคนละชื่อ)</p>
      <div className="flex flex-wrap gap-2">
        <input value={room} onChange={(event) => setRoom(event.target.value)} placeholder="ชื่อห้อง" className={input} />
        <button type="button" className={button} disabled={!socket} onClick={join}>
          เข้าห้อง (room:join)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().loadHistory(API_URL, room)}
        >
          โหลดประวัติ (loadHistory)
        </button>
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="ข้อความ" className={input} />
        <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().send(room, text)}>
          ส่งเข้าห้อง (chat:send)
        </button>
      </div>
      <p role="status">ack จาก room:join: {joined}</p>
      <ul className="space-y-1">
        {messages.map((message, index) => (
          <li key={index} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
            <span className="font-medium">{message.from}:</span> {message.text}
          </li>
        ))}
      </ul>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
