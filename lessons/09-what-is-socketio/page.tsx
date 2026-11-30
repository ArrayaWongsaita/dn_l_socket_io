"use client";

import { API_URL } from "@/lib/config";
import { useLesson } from "./client.ts";

export default function WhatIsSocketIoLesson() {
  const { handshake, unknown, peek, peekUnknown } = useLesson();
  const button = "rounded bg-indigo-600 px-3 py-1 text-white";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">09. Socket.IO คืออะไร</h1>
      <section className="space-y-4 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="space-y-2">
          <button onClick={() => peekUnknown(API_URL)} className={button}>
            ถามด้วย sid ที่ไม่มี
          </button>
          <p className="break-all font-mono">{unknown}</p>
        </div>
        <div className="space-y-2">
          <button onClick={() => peek(API_URL)} className={button}>
            ถามตอนเริ่มต้น
          </button>
          <p className="break-all font-mono">{handshake}</p>
        </div>
      </section>
    </div>
  );
}
