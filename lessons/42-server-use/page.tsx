"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function ServerUseLesson() {
  const socket = useLesson((state) => state.socket);
  const connected = useLesson((state) => state.connected);
  const error = useLesson((state) => state.error);
  const [token, setToken] = useState("secret");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "secret");
    return () => {
      useLesson.getState().socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">41. ด่านตรวจตอนต่อ: server.use</h1>
      <p>middleware ตรวจ token ก่อนสายจะต่อเสร็จ สายที่ไม่ผ่านไม่ได้ event connect</p>
      <div className="flex flex-wrap gap-2">
        <input
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="token"
          className="rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
        />
        <button
          type="button"
          className={button}
          onClick={() => useLesson.getState().connect(API_URL, token)}
        >
          ต่อด้วย token นี้
        </button>
      </div>
      <p role="status">สถานะ: {connected ? "ต่อแล้ว" : error ? `ไม่ผ่าน: ${error}` : "ยังไม่ต่อ"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
