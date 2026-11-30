"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

const buttonClass = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

export default function OnOffLesson() {
  const socket = useLesson((state) => state.socket);
  const status = useLesson((state) => state.status);
  const news = useLesson((state) => state.news);
  const listening = useLesson((state) => state.listening);
  const { entries, clear } = useSocketLog(socket);
  const connected = status === "ต่อแล้ว";

  useEffect(() => {
    useLesson.getState().init(API_URL);
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">21. ติดและถอด listener</h1>
      <p>สถานะ: {status}</p>
      <div className="flex flex-wrap gap-2">
        <button className={buttonClass} disabled={!socket || status !== "ยังไม่ต่อ"} onClick={() => useLesson.getState().connect()}>
          ต่อเข้า namespace
        </button>
        <button className={buttonClass} disabled={!connected || listening} onClick={() => useLesson.getState().listen()}>
          ฟังข่าว
        </button>
        <button className={buttonClass} disabled={!connected || !listening} onClick={() => useLesson.getState().stopListening()}>
          หยุดฟัง
        </button>
        <button className={buttonClass} disabled={!connected} onClick={() => socket?.emit("shout")}>
          ขอข่าว
        </button>
      </div>
      <p>ข่าว: {news.join(" · ") || "ยังไม่มีข่าว"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
