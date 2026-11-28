"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useLog } from "@/lib/log";
import { fetchStats, postNotice, startPolling } from "./client.ts";
import type { Notice, Stats } from "./server.ts";

// บท 01: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เปิดสองแท็บ: เขียนประกาศในแท็บหนึ่ง แล้วดูว่าอีกแท็บเห็นช้าแค่ไหน และถามไปกี่ครั้งกว่าจะได้ของใหม่
export default function PollingLesson() {
  const [everyMs, setEveryMs] = useState(3000);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [text, setText] = useState("");
  const [mine, setMine] = useState({ asked: 0, changed: 0 });
  const [stats, setStats] = useState<Stats | null>(null);
  const { entries, add, clear } = useLog();

  useEffect(() => {
    add("system", `เริ่ม polling ทุก ${everyMs / 1000} วินาที`);
    const stop = startPolling(API_URL, everyMs, (n, changed) => {
      add("sent", "GET /lesson01/notice");
      add("received", changed ? `version ${n.version}: "${n.text}" (ของใหม่!)` : `version ${n.version} (เหมือนเดิม)`);
      setNotice(n);
      setMine((m) => ({ asked: m.asked + 1, changed: m.changed + (changed ? 1 : 0) }));
    });
    return () => stop();
  }, [everyMs, add]);

  const send = async () => {
    const reply = await postNotice(API_URL, text);
    add("sent", `POST /lesson01/notice "${text}"`);
    add("received", `บันทึกแล้วเป็น version ${reply.version}`);
    setText("");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">01. HTTP กับ polling</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          ประกาศล่าสุด: <strong>{notice ? `${notice.text} (version ${notice.version})` : "-"}</strong>
        </p>
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="เขียนประกาศใหม่" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง (POST)
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          ถามทุก
          <select value={everyMs} onChange={(e) => setEveryMs(Number(e.target.value))} className="rounded border border-zinc-300 bg-transparent px-1 dark:border-zinc-700">
            {[1000, 3000, 5000].map((ms) => (
              <option key={ms} value={ms}>
                {ms / 1000} วินาที
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm">
          แท็บนี้ถามไปแล้ว <strong>{mine.asked}</strong> ครั้ง ได้ของใหม่ <strong>{mine.changed}</strong> ครั้ง
          {mine.asked > 0 && <> (เสียเปล่า {Math.round(((mine.asked - mine.changed) / mine.asked) * 100)}%)</>}
        </p>
        <p className="text-sm">
          <button onClick={async () => setStats(await fetchStats(API_URL))} className="underline">
            ดูสถิติรวมทุกแท็บ
          </button>
          {stats && <> : server ตอบ GET ไป {stats.requests} ครั้ง ประกาศเปลี่ยน {stats.changes} ครั้ง</>}
        </p>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
