"use client";

import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function TransportsLesson() {
  const socket = useLesson((state) => state.socket);
  const id = useLesson((state) => state.id);
  const transports = useLesson((state) => state.transports);
  const reply = useLesson((state) => state.reply);
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">14. สายที่ใช้: polling แล้ว upgrade</h1>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={socket !== null} onClick={() => useLesson.getState().connect(API_URL)}>
          ต่อเข้า namespace
        </button>
        <button className={button} disabled={socket === null} onClick={() => void useLesson.getState().ask("hello")}>
          ถาม hello
        </button>
      </div>
      <p>id: {id || "—"}</p>
      <p>สายที่ใช้: {transports.join(" → ") || "—"}</p>
      <p>คำตอบ: {reply}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
