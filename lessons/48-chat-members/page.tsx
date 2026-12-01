"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 48: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// กดปุ่มแล้วถาม server ว่าห้องนี้มีใครอยู่; รายชื่อมาจาก fetchSockets ฝั่ง server
export default function ChatMembersLesson() {
  const socket = useLesson((state) => state.socket);
  const me = useLesson((state) => state.me);
  const [name, setName] = useState("dao");
  const [room, setRoom] = useState("general");
  const [joined, setJoined] = useState("ยังไม่ได้เข้าห้อง");
  const [memberList, setMemberList] = useState("ยังไม่ได้ถาม");
  const [total, setTotal] = useState("ยังไม่ได้นับ");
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
      <h1 className="text-2xl font-semibold">48. ใครอยู่ในห้อง</h1>
      <p>เข้าห้องก่อน แล้วถาม server ว่าห้องนี้มีใครอยู่ (เปิดสองแท็บด้วยชื่อคนละชื่อ แล้วเข้าห้องเดียวกัน)</p>
      <div className="flex flex-wrap gap-2">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="ชื่อเล่น" className={input} />
        <button
          type="button"
          className={button}
          onClick={() => {
            setJoined("ยังไม่ได้เข้าห้อง");
            setMemberList("ยังไม่ได้ถาม");
            setTotal("ยังไม่ได้นับ");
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
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().members(room).then(
            (names) => setMemberList(names.join(", ") || "ไม่มีใคร"),
            () => setMemberList("หมดเวลารอคำตอบ"),
          )}
        >
          ดูสมาชิก (room:members)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().count().then(
            (n) => setTotal(String(n)),
            () => setTotal("หมดเวลารอคำตอบ"),
          )}
        >
          นับทุกคน (room:count)
        </button>
      </div>
      <p role="status">ฉันคือ: {me}</p>
      <p role="status">ack จาก room:join: {joined}</p>
      <p role="status">สมาชิกในห้อง: {memberList}</p>
      <p role="status">socket ที่ต่ออยู่ทั้งหมด: {total}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
