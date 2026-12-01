"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function AckReturnLesson() {
  const socket = useLesson((state) => state.socket);
  const answer = useLesson((state) => state.answer);
  const ask = useLesson((state) => state.ask);
  const { entries, clear } = useSocketLog(socket);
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
      <h1 className="text-2xl font-semibold">27. ack: server ตอบด้วย return</h1>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void ask("math:double", 4)}
        >
          ถามสองเท่าของ 4 (math:double)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void ask("math:add", { a: 2, b: 3 })}
        >
          ถามผลบวกของ 2 กับ 3 (math:add)
        </button>
      </div>
      <p role="status">คำตอบ: {answer || "—"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
