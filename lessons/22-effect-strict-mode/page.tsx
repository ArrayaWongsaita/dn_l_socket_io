"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function EffectStrictModeLesson() {
  const socket = useLesson((state) => state.socket);
  const connected = useLesson((state) => state.connected);
  const news = useLesson((state) => state.news);
  const { entries, clear } = useSocketLog(socket);

  useEffect(() => useLesson.getState().start(API_URL), []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">22. useEffect, cleanup และ Strict Mode</h1>
      <p>สถานะ: {connected ? "ต่อแล้ว" : "ยังไม่ต่อ"}</p>
      <button
        type="button"
        className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50"
        disabled={!connected}
        onClick={() => socket?.emit("shout")}
      >
        ขอข่าว
      </button>
      <p>ข่าว: {news.join(" · ") || "ยังไม่มีข่าว"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
