"use client";

import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function IoConnectLesson() {
  const socket = useLesson((state) => state.socket);
  const reply = useLesson((state) => state.reply);
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">12. io(): ต่อเข้า namespace</h1>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={socket !== null} onClick={() => useLesson.getState().connect(API_URL)}>
          ต่อเข้า namespace
        </button>
        <button className={button} disabled={socket === null} onClick={() => void useLesson.getState().ask("hello")}>
          ถาม hello
        </button>
      </div>
      <p>คำตอบ: {reply}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
