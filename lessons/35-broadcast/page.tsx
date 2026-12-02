"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useSocketToast } from "@/lib/use-socket-toast";
import { useLesson } from "./client.ts";

export default function BroadcastLesson() {
  const socket = useLesson((state) => state.socket);
  const [count, setCount] = useState<number | string>("—");
  const { entries, clear } = useSocketLog(socket);
  useSocketToast(socket, ["shout", "shout:notice"]);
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
      <h1 className="text-2xl font-semibold">35. ทุกคนยกเว้นฉัน</h1>
      <p>เปิดหน้านี้สองแท็บ แล้วส่งข้อความจากแท็บใดก็ได้</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().who().then(setCount, () => setCount("หมดเวลารอคำตอบ"))}
        >
          นับ client ที่ต่ออยู่ (who)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => useLesson.getState().shout("hi")}
        >
          ส่ง hi (shout)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => useLesson.getState().shoutOthers("hi")}
        >
          ส่ง hi ให้คนอื่น (shout:others)
        </button>
      </div>
      <p role="status">จำนวน client ที่ต่ออยู่: {count}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
