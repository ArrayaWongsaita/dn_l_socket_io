"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 50: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เข้าห้อง general แล้วกด "ทำให้หลุด (engine.close)": Socket.IO ต่อใหม่เอง และ client กลับเข้าห้องเดิม
export default function ChatRejoinLesson() {
  const socket = useLesson((state) => state.socket);
  const me = useLesson((state) => state.me);
  const room = useLesson((state) => state.room);
  const [name, setName] = useState("dao");
  const [input, setInput] = useState("general");
  const [text, setText] = useState("hi");
  const [joined, setJoined] = useState("ยังไม่ได้เข้าห้อง");
  const [rooms, setRooms] = useState("ยังไม่ได้ถาม");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";
  const inputClass = "rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "dao");
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  const join = () => void useLesson.getState().join(input).then(
    (ack) => setJoined(JSON.stringify(ack)),
    () => setJoined("หมดเวลารอคำตอบ"),
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">50. กลับมาเข้าห้องเดิมหลัง reconnect</h1>
      <p>เข้าห้องก่อน แล้วกด "ทำให้หลุด": Socket.IO ต่อใหม่เอง และ client กลับเข้าห้องเดิมให้ (เปิดสองแท็บด้วยชื่อคนละชื่อ)</p>
      <div className="flex flex-wrap gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="ชื่อเล่น" className={inputClass} />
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
        <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="ชื่อห้อง" className={inputClass} />
        <button type="button" className={button} disabled={!socket} onClick={join}>
          เข้าห้อง (room:join)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().rooms().then((list) => setRooms(JSON.stringify(list)))}
        >
          ดูห้องใน server (room:list)
        </button>
        <button type="button" className={button} disabled={!socket} onClick={() => socket?.io.engine?.close()}>
          ทำให้หลุด (engine.close)
        </button>
        <button type="button" className={button} disabled={!socket} onClick={() => socket?.disconnect()}>
          ตัดสาย (disconnect)
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="ข้อความ" className={inputClass} />
        <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().send(input, text)}>
          ส่งเข้าห้อง (chat:send)
        </button>
      </div>
      <p role="status">ฉันคือ: {me}</p>
      <p role="status">ห้องที่จำไว้: {room || "ยังไม่มี"}</p>
      <p role="status">ack จาก room:join: {joined}</p>
      <p role="status">ห้องใน server: {rooms}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
