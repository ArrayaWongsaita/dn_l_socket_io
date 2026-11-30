"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function AckOrErrorLesson() {
  const socket = useLesson((state) => state.socket);
  const result = useLesson((state) => state.result);
  const error = useLesson((state) => state.error);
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
      <h1 className="text-2xl font-semibold">33. client รอทั้ง ack และ error</h1>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().div(6, 3)}
        >
          หาร 6 ด้วย 3 (math:div)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().div(1, 0)}
        >
          หาร 1 ด้วย 0 (math:div)
        </button>
      </div>
      <p role="status">คำตอบ: {result} · error: {error}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
