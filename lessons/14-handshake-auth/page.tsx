"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { saveCurrentUser, useCurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { tokenFor, useLesson } from "./client.ts";

// บท 14: หน้าเลือกผู้ใช้ (ไม่ต้องแก้ไฟล์นี้)
// เลือกผู้ใช้ = ได้ token ไปต่อ /lesson14 (start ข้อ 3) แล้ว server บอกว่าเราเป็นใคร (whoami)
// ผู้ใช้ที่เลือกถูกจำไว้ในแท็บนี้ บทต่อไปใช้ต่อได้ (RequireUser)  ลอง Mallory ดู: token ไม่อยู่ในตาราง จึงโดนปฏิเสธ
// เปิดสองแท็บเป็นคนละคน แล้วลองติ๊ก "แอบอ้างเป็น Alice": server ต้องประทับชื่อจริงของคนส่ง (ข้อ 2)
const names = ["Alice", "Bob", "Carol", "Dave", "Mallory"];

export default function HandshakeAuthLesson() {
  const saved = useCurrentUser();
  const [pick, setPick] = useState<string | null>(null);
  const name = pick ?? saved?.name ?? null;
  const token = name ? tokenFor(name) : null;
  const { socket, outcome, feed, start, connect, sendSay } = useLesson();
  const me = outcome && "user" in outcome ? outcome.user : null;
  const problem = outcome && "problem" in outcome ? outcome.problem : null;
  const [text, setText] = useState("");
  const [spoof, setSpoof] = useState(false);
  const { entries, add, clear } = useSocketLog(socket);

  // เลือกชื่อเมื่อไร ต่อใหม่ด้วย token ของชื่อนั้น (และปิด socket ของชื่อเดิม)
  useEffect(() => {
    if (!token) return;
    setPick((current) => current ?? name);
    return start(API_URL, token);
  }, [name, start, token]);

  const logOutcome = useEffectEvent(() => {
    if (problem !== null) {
      saveCurrentUser(null);
      add("system", `ต่อด้วย ${token} ไม่ได้: ${problem}`);
    } else {
      if (me) saveCurrentUser(me);
      add("system", `ต่อติดด้วย ${token}: server บอกว่าเป็น ${me?.name ?? "(ไม่รู้ว่าใคร)"}`);
    }
  });

  useEffect(() => {
    if (outcome) logOutcome();
    else if (socket) connect();
  }, [socket, outcome, connect]);

  const send = () => {
    const result = sendSay(text, spoof ? "Alice" : undefined);
    if (result === "disconnected") {
      add("system", "ยังไม่ได้ต่อ server (เลือกผู้ใช้หรือยัง? รัน pnpm dev หรือยัง?)");
      return;
    }
    if (result === "unknown-user") {
      add("system", "server ยังไม่ยืนยันผู้ใช้ (ทำข้อ 1 แล้วหรือยัง?)");
      return;
    }
    setText("");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">14. ระบุตัวตนตอน handshake</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">เลือกว่าแท็บนี้เป็นใคร (ได้ token ไปกับ handshake)</p>
        <div className="flex flex-wrap gap-2">
          {names.map((n) => (
            <button key={n} onClick={() => setPick(n)} className={`rounded border px-3 py-1 ${n === name ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}>
              {n}
            </button>
          ))}
        </div>
        <p className="text-sm">
          {me && <span className="text-emerald-700 dark:text-emerald-400">server รู้จักแท็บนี้เป็น {me.name} (id {me.id})</span>}
          {problem && <span className="text-red-700 dark:text-red-400">ต่อไม่ได้: {problem}</span>}
          {!me && !problem && <span className="text-zinc-500">ยังไม่ได้เลือก หรือกำลังต่อ</span>}
        </p>
      </section>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="พิมพ์ข้อความ" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง (say)
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={spoof} onChange={(e) => setSpoof(e.target.checked)} /> แอบอ้างเป็น Alice (ใส่ from: &quot;Alice&quot; ใน body)
        </label>
        <ul className="space-y-1 text-sm">
          {feed.length === 0 && <li className="text-zinc-500">- ยังไม่มีข้อความ</li>}
          {feed.map((said, i) => (
            <li key={i}>
              <span className="font-medium">{said.from}:</span> {said.text}
            </li>
          ))}
        </ul>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
