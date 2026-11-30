"use client";

import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

export default function ReconnectLesson() {
  const socket = useLesson((state) => state.socket);
  const connected = useLesson((state) => state.connected);
  const reason = useLesson((state) => state.reason);
  const connects = useLesson((state) => state.connects);
  const attempts = useLesson((state) => state.attempts);
  const { entries, add, clear } = useSocketLog(socket);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">19. reconnect: ต่อใหม่ให้เอง</h1>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={socket?.active} onClick={() => useLesson.getState().connect(API_URL)}>
          ต่อเข้า namespace
        </button>
        <button className={button} disabled={!connected} onClick={() => void useLesson.getState().hello().then(
          (reply) => add("received", reply),
          () => add("system", "ไม่ได้รับคำตอบจาก hello"),
        )}>
          ส่ง hello
        </button>
        <button className={button} disabled={!connected} onClick={() => useLesson.getState().kick()}>
          ส่ง kick
        </button>
        <button className={button} disabled={!connected} onClick={() => useLesson.getState().drop()}>
          ส่ง drop
        </button>
      </div>
      <p>สถานะ: {connected ? "ต่ออยู่" : "ไม่ได้ต่อ"}</p>
      <p>เหตุผลที่สายหลุด: {reason}</p>
      <p>ต่อสำเร็จ: {connects} ครั้ง</p>
      <p>พยายามต่อใหม่: {attempts} ครั้ง</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
