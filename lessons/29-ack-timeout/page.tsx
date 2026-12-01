"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function AckTimeoutLesson() {
  const socket = useLesson((state) => state.socket);
  const pingReply = useLesson((state) => state.pingReply);
  const answer = useLesson((state) => state.answer);
  const result = useLesson((state) => state.result);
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
      <h1 className="text-2xl font-semibold">29. รอ ack ได้ไม่เกินกี่ ms</h1>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().ping()}
        >
          ส่ง ping
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().add(2, 3)}
        >
          ถามผลบวกของ 2 กับ 3 (math:add)
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().askSlow()}
        >
          ถาม slow
        </button>
      </div>
      <p role="status">คำตอบ ping: {pingReply} · ผลบวก: {answer} · คำตอบ slow: {result}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
