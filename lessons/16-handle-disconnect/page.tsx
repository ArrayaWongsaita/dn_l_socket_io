"use client";

import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function HandleDisconnectLesson() {
  const socket = useLesson((state) => state.socket);
  const id = useLesson((state) => state.id);
  const count = useLesson((state) => state.count);
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">16. server รู้ว่าใครออก</h1>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={socket !== null} onClick={() => useLesson.getState().connect(API_URL)}>
          ต่อเข้า namespace
        </button>
        <button className={button} disabled={!id} onClick={() => void useLesson.getState().who().catch(() => undefined)}>
          ถาม who
        </button>
        <button className={button} disabled={!id} onClick={() => useLesson.getState().disconnect()}>
          ตัดสายแท็บนี้
        </button>
      </div>
      <p>id: {id || "—"}</p>
      <p>จำนวนสายที่ server จำได้: {count ?? "—"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
