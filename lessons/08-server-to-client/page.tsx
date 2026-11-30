"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 08: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ต่อติดแล้ว server ส่ง welcome มาเอง (ข้อ 1): ใน log จะเห็น ← welcome โดยแท็บนี้ไม่ได้ส่งอะไรไปก่อน
// กด "ทักทาย": ส่ง hello แล้วรอ hello:reply (ข้อ 2 ฝั่ง server, ข้อ 3 sayHello)
// เปิดสองแท็บ: ทักทายจากแท็บหนึ่ง อีกแท็บไม่ได้ hello:reply เลย (client.emit ส่งหาแท็บเดียว)
export default function ServerToClientLesson() {
  const { socket, welcome, myId, name, reply, start, connect, askWhoami, setName, sayHello } = useLesson();
  const [sending, setSending] = useState(false);
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => start(API_URL), [start]);
  useEffect(() => {
    if (socket) connect();
  }, [socket, connect]);

  const hello = async () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server");
      return;
    }
    setSending(true);
    try {
      await sayHello(name);
    } catch {
      // store ใส่ข้อความบอกไว้ใน reply แล้ว
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">08. Server ส่งหา Client</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          welcome (ข้อ 1): <strong>{welcome ? `${welcome.text} (id ${welcome.id})` : "ยังไม่ได้"}</strong>
        </p>
        <div className="flex items-center gap-2">
          <button onClick={askWhoami} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
            ถาม id ของแท็บนี้ (whoami)
          </button>
          <span className="text-sm">{myId ?? "-"}</span>
        </div>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อของคุณ" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={hello} disabled={sending} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">
            ทักทาย (hello)
          </button>
        </div>
        <p>
          คำตอบ (ข้อ 2-3): <strong>{reply ?? "-"}</strong>
        </p>
        <p className="text-sm text-zinc-500">เปิดอีกแท็บแล้วทักทายจากแท็บนี้: อีกแท็บไม่มี ← hello:reply ใน log</p>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
