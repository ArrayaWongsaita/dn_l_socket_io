"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function RoomJoinLesson() {
  const socket = useLesson((state) => state.socket);
  const me = useLesson((state) => state.me);
  const [room, setRoom] = useState("general");
  const [answer, setAnswer] = useState("ยังไม่ได้เข้าห้อง");
  const [rooms, setRooms] = useState<string[]>([]);
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "dao");
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  const refresh = () => void useLesson.getState().rooms().then(setRooms, () => setRooms([]));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">43. เข้าห้องแชทพร้อม ack</h1>
      <p>room:join พาแท็บนี้เข้าห้อง แล้ว server ตอบ ack ว่าเข้าสำเร็จหรือไม่</p>
      <div className="flex flex-wrap gap-2">
        <input
          value={room}
          onChange={(event) => setRoom(event.target.value)}
          placeholder="ชื่อห้อง"
          className="rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
        />
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() =>
            void useLesson.getState().join(room).then(
              (ack) => {
                setAnswer(JSON.stringify(ack));
                refresh();
              },
              () => setAnswer("หมดเวลารอคำตอบ"),
            )
          }
        >
          เข้าห้อง (room:join)
        </button>
        <button type="button" className={button} disabled={!socket} onClick={refresh}>
          ดูห้องของฉัน (room:list)
        </button>
      </div>
      <p role="status">ฉันคือ: {me}</p>
      <p role="status">ack จาก room:join: {answer}</p>
      <p role="status">ห้องของฉัน: {rooms.join(", ") || "ยังไม่ได้เข้าห้อง"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
