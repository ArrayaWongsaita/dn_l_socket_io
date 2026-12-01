"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function ChatSaveLesson() {
  const socket = useLesson((state) => state.socket);
  const me = useLesson((state) => state.me);
  const [name, setName] = useState("dao");
  const [room, setRoom] = useState("general");
  const [text, setText] = useState("hi");
  const [joined, setJoined] = useState("ยังไม่ได้เข้าห้อง");
  const [count, setCount] = useState("ยังไม่ได้นับ");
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
      <h1 className="text-2xl font-semibold">45. บันทึกข้อความลงฐานข้อมูล</h1>
      <p>chat:send บันทึกข้อความลงตาราง Message ก่อนส่ง chat:message ให้คนในห้อง (เปิดสองแท็บด้วยชื่อคนละชื่อ)</p>
      <div className="flex flex-wrap gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="ชื่อเล่น" className={input} />
        <button
          type="button"
          className={button}
          onClick={() => {
            setJoined("ยังไม่ได้เข้าห้อง");
            useLesson.getState().connect(API_URL, name);
          }}
        >
          ต่อด้วยชื่อนี้
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={room} onChange={(event) => setRoom(event.target.value)} placeholder="ชื่อห้อง" className={input} />
        <button type="button" className={button} disabled={!socket} onClick={join}>
          เข้าห้อง (room:join)
        </button>
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="ข้อความ" className={input} />
        <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().send(room, text)}>
          ส่งเข้าห้อง (chat:send)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().count(room).then((n) => setCount(String(n)), () => setCount("หมดเวลารอคำตอบ"))}
        >
          นับในฐานข้อมูล (chat:count)
        </button>
      </div>
      <p role="status">ฉันคือ: {me}</p>
      <p role="status">ack จาก room:join: {joined}</p>
      <p role="status">ข้อความในห้องจากฐานข้อมูล: {count}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
