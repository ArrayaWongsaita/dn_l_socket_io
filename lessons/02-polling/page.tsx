"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/config";
import { useLesson } from "./client.ts";

// บท 02: หน้าเว็บกระดานประกาศ
export default function PollingLesson() {
  const { notice, timer, startPolling, stopPolling } = useLesson();
  const [requests, setRequests] = useState(0);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    fetch(`${API_URL}/lesson02/stats`, { cache: "no-store" })
      .then((response) => response.json())
      .then((stats) => setRequests(stats.requests));
  }, [notice]);
  useEffect(() => stopPolling, [stopPolling]);

  async function writeNotice() {
    const text = window.prompt("เขียนประกาศใหม่");
    if (text === null) return;
    await fetch(`${API_URL}/lesson02/notice`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">02. Polling: ถามซ้ำทุก N วินาที</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>ประกาศ <strong>{notice.text}</strong> (version {notice.version})</p>
        <p>ถามไป {requests} ครั้ง</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => startPolling(API_URL, 1000)} disabled={timer !== null} className={button}>
            เริ่ม polling (1 วินาที)
          </button>
          <button onClick={stopPolling} disabled={timer === null} className={button}>หยุด</button>
          <button onClick={writeNotice} className={button}>เขียนประกาศใหม่</button>
        </div>
      </section>
    </div>
  );
}
