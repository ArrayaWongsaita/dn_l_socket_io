"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 49: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เปิดสองแท็บด้วยชื่อคนละชื่อ เข้าห้องเดียวกัน แล้วกดตัดสายแท็บหนึ่ง: อีกแท็บเห็น chat:left
export default function ChatDisconnectingLesson() {
  const socket = useLesson((state) => state.socket);
  const me = useLesson((state) => state.me);
  const left = useLesson((state) => state.left);
  const [name, setName] = useState("dao");
  const [room, setRoom] = useState("general");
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
      <h1 className="text-2xl font-semibold">49. รู้ห้องก่อนสายหลุด</h1>
      <p>เปิดสองแท็บด้วยชื่อคนละชื่อ เข้าห้องเดียวกัน แล้วกดตัดสายแท็บหนึ่ง: อีกแท็บจะได้ chat:left</p>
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
        <button type="button" className={button} disabled={!socket} onClick={() => socket?.disconnect()}>
          ตัดสาย (disconnect)
        </button>
      </div>
      <p role="status">ฉันคือ: {me}</p>
      <p role="status">ack จาก room:join: {joined}</p>
      <p role="status">chat:left ที่ได้รับ: {left.join(", ") || "ยังไม่มี"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
