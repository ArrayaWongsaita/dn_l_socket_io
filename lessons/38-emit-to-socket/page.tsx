"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useSocketToast } from "@/lib/use-socket-toast";
import { useLesson } from "./client.ts";

export default function EmitToSocketLesson() {
  const socket = useLesson((state) => state.socket);
  const myId = useLesson((state) => state.myId);
  const inbox = useLesson((state) => state.inbox);
  const [target, setTarget] = useState("");
  const { entries, clear } = useSocketLog(socket);
  useSocketToast(socket, ["dm", "hello"]);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL);
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">38. ส่งหาคนเดียวด้วย socket id</h1>
      <p>id ของฉัน: <code>{myId || "ยังไม่ต่อ"}</code> (เปิดอีกแท็บ แล้วคัดลอก id มาใส่ช่องด้านล่าง)</p>
      <div className="flex flex-wrap gap-2">
        <input
          className="rounded border px-2 py-1"
          placeholder="id ของเพื่อน"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
        />
        <button type="button" className={button} disabled={!socket || !target} onClick={() => useLesson.getState().dm(target, "hi")}>
          ส่ง hi หาเพื่อน
        </button>
        <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().hello()}>
          ทักตัวเอง (hello)
        </button>
      </div>
      <p role="status">ข้อความที่ได้รับ: {inbox.map((message) => `${message.from}: ${message.text}`).join(" | ") || "ยังไม่มี"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
