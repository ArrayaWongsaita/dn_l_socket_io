"use client";

import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { saveCurrentUser, useCurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { connectAs, sendSay, tokenFor, whoAmI } from "./client.ts";
import type { Said, User } from "./server.ts";

// บท 14: หน้าเลือกผู้ใช้ (ไม่ต้องแก้ไฟล์นี้)
// เลือกผู้ใช้ = ได้ token ไปต่อ /lesson14 (connectAs ข้อ 3) แล้ว server บอกว่าเราเป็นใคร (whoami)
// ผู้ใช้ที่เลือกถูกจำไว้ในแท็บนี้ บทต่อไปใช้ต่อได้ (RequireUser)  ลอง Mallory ดู: token ไม่อยู่ในตาราง จึงโดนปฏิเสธ
// เปิดสองแท็บเป็นคนละคน แล้วลองติ๊ก "แอบอ้างเป็น Alice": server ต้องประทับชื่อจริงของคนส่ง (ข้อ 2)
const names = ["Alice", "Bob", "Carol", "Dave", "Mallory"];

export default function HandshakeAuthLesson() {
  const saved = useCurrentUser();
  const [pick, setPick] = useState<string | null>(null);
  const name = pick ?? saved?.name ?? null;
  const [socket, setSocket] = useState<Socket | null>(null);
  const [me, setMe] = useState<User | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [spoof, setSpoof] = useState(false);
  const [feed, setFeed] = useState<Said[]>([]);
  const { entries, add, clear } = useSocketLog(socket);

  // เลือกชื่อเมื่อไร ต่อใหม่ด้วย token ของชื่อนั้น (และปิด socket ของชื่อเดิม)
  useEffect(() => {
    if (!name) return;
    let alive = true;
    let opened: Socket | null = null;
    connectAs(API_URL, tokenFor(name))
      .then(async (s) => {
        if (!alive) return s.close();
        opened = s;
        setSocket(s);
        const user = await whoAmI(s);
        if (!alive) return;
        setMe(user);
        setProblem(null);
        if (user) saveCurrentUser(user);
        add("system", `ต่อติดด้วย ${tokenFor(name)}: server บอกว่าเป็น ${user ? user.name : "(ไม่รู้ว่าใคร)"}`);
      })
      .catch((error: Error) => {
        if (!alive) return;
        setMe(null);
        setProblem(error.message);
        saveCurrentUser(null);
        add("system", `ต่อด้วย ${tokenFor(name)} ไม่ได้: ${error.message}`);
      });
    return () => {
      alive = false;
      opened?.close();
      setSocket(null);
    };
  }, [name, add]);

  useEffect(() => {
    if (!socket) return;
    const onSaid = (said: Said) => setFeed((old) => [said, ...old].slice(0, 8));
    socket.on("said", onSaid);
    return () => {
      socket.off("said", onSaid);
    };
  }, [socket]);

  const send = () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server (เลือกผู้ใช้หรือยัง? รัน pnpm dev หรือยัง?)");
      return;
    }
    sendSay(socket, text, spoof ? "Alice" : undefined);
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
