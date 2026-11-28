"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { listenEcho, listenShouts, sendShout } from "./client.ts";
import type { Shout } from "./server.ts";

// บท 11: หน้าตะโกน (ไม่ต้องแก้ไฟล์นี้)
// เปิดสามแท็บ แล้วตะโกนจากแท็บหนึ่ง: ดูว่าแต่ละแท็บได้ช่องไหนบ้าง
//   ถึงฉันคนเดียว (shout:echo) = แท็บที่ส่งเท่านั้น, ทุกคน (shout:all) = ทุกแท็บ, ทุกคนยกเว้นฉัน (shout:others) = แท็บอื่น
type Column = "echo" | "all" | "others";
const columns: { key: Column; title: string; hint: string }[] = [
  { key: "echo", title: "ถึงฉันคนเดียว", hint: "shout:echo (ตัวอย่าง)" },
  { key: "all", title: "ทุกคน", hint: "shout:all (ข้อ 1)" },
  { key: "others", title: "ทุกคนยกเว้นฉัน", hint: "shout:others (ข้อ 2)" },
];

export default function BroadcastLesson() {
  const [socket] = useState(() => (typeof window === "undefined" ? null : io(API_URL + "/lesson11", { autoConnect: false })));
  const [text, setText] = useState("");
  const [myId, setMyId] = useState<string | null>(null);
  const [inbox, setInbox] = useState<Record<Column, Shout[]>>({ echo: [], all: [], others: [] });
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    if (!socket) return;
    const keep = (column: Column, shout: Shout) => setInbox((old) => ({ ...old, [column]: [shout, ...old[column]].slice(0, 6) }));
    // ตัวฟังมีชื่อ: listenEcho และ listenShouts (ข้อ 3) คืนฟังก์ชันที่ off ตัวฟังตัวเดิมของมันเอง
    const onConnect = () => setMyId(socket.id ?? null);
    socket.on("connect", onConnect);
    const stopEcho = listenEcho(socket, (shout) => keep("echo", shout));
    const stopShouts = listenShouts(socket, (kind, shout) => keep(kind, shout));
    socket.connect();
    return () => {
      stopEcho();
      stopShouts();
      socket.off("connect", onConnect);
      socket.disconnect();
    };
  }, [socket]);

  const send = () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)");
      return;
    }
    sendShout(socket, text);
    setText("");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">11. ทุกคน / ทุกคนยกเว้นฉัน</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">เปิดหน้านี้สามแท็บ แล้วตะโกนจากแท็บหนึ่ง ดูว่าแต่ละแท็บได้ช่องไหน (แท็บนี้: {myId ?? "ยังไม่ต่อ"})</p>
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="พิมพ์แล้วตะโกน" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ตะโกน (shout)
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.key} className="rounded border border-zinc-200 p-2 dark:border-zinc-700">
              <p className="font-medium">{column.title}</p>
              <p className="text-xs text-zinc-500">{column.hint}</p>
              <ul className="mt-1 space-y-1 text-sm">
                {inbox[column.key].length === 0 && <li className="text-zinc-500">- ยังไม่มี</li>}
                {inbox[column.key].map((shout, i) => (
                  <li key={i}>
                    {shout.text} <span className="text-xs text-zinc-500">({shout.from === myId ? "แท็บนี้" : shout.from.slice(0, 6)})</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
