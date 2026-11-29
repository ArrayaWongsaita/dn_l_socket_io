"use client";

import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { sayHello } from "./client.ts";
import type { Welcome } from "./server.ts";

// บท 08: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ต่อติดแล้ว server ส่ง welcome มาเอง (ข้อ 1): ใน log จะเห็น ← welcome โดยแท็บนี้ไม่ได้ส่งอะไรไปก่อน
// กด "ทักทาย": ส่ง hello แล้วรอ hello:reply (ข้อ 2 ฝั่ง server, ข้อ 3 sayHello)
// เปิดสองแท็บ: ทักทายจากแท็บหนึ่ง อีกแท็บไม่ได้ hello:reply เลย (client.emit ส่งหาแท็บเดียว)
export default function ServerToClientLesson() {
  const [socket] = useState(() => (typeof window === "undefined" ? null : io(API_URL + "/lesson08", { autoConnect: false })));
  const [welcome, setWelcome] = useState<Welcome | null>(null);
  const [myId, setMyId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const inFlight = useRef(false);
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    if (!socket) return;
    // ฟังก่อน แล้วค่อยต่อ: welcome มาทันทีที่ต่อติด ถ้าฟังทีหลังจะพลาด
    const onWelcome = (data: Welcome) => setWelcome(data);
    const onWhoami = (data: { id: string }) => setMyId(data.id);
    socket.on("welcome", onWelcome);
    socket.on("whoami:reply", onWhoami);
    socket.connect();
    return () => {
      socket.off("welcome", onWelcome);
      socket.off("whoami:reply", onWhoami);
      socket.disconnect();
    };
  }, [socket]);

  const hello = async () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server");
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setWaiting(true);
    try {
      setReply((await sayHello(socket, name)).text);
    } catch {
      setReply("ไม่มี hello:reply ใน 2 วินาที (ทำข้อ 2 หรือยัง?)");
    } finally {
      inFlight.current = false;
      setWaiting(false);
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
          <button onClick={() => socket?.connected && socket.emit("whoami")} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
            ถาม id ของแท็บนี้ (whoami)
          </button>
          <span className="text-sm">{myId ?? "-"}</span>
        </div>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อของคุณ" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={hello} disabled={waiting} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">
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
