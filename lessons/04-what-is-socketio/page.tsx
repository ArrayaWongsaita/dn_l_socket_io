"use client";

import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { connectLesson, sayHello, waitForConnect } from "./client.ts";

// บท 04: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เปิดหน้านี้แล้วดูใน log: socket ต่อติดด้วย polling ก่อน แล้ว upgrade เป็น websocket
// จากนั้นกดส่ง hello และ ping (ping ตอบได้เมื่อทำข้อ 1 แล้ว) เปิดสองแท็บ: แต่ละแท็บได้ socket id ของตัวเอง
export default function WhatIsSocketIoLesson() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [id, setId] = useState("");
  const [transport, setTransport] = useState("-");
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    const s = connectLesson(API_URL);
    setSocket(s);
    // transport แรกรู้ตอนสายระดับล่าง (Engine.IO) เปิด ซึ่งมาก่อน event connect
    const onOpen = () => {
      const engine = s.io.engine;
      setTransport(engine.transport.name);
      add("system", `ต่อครั้งแรกด้วย ${engine.transport.name}`);
      engine.once("upgrade", (t) => {
        setTransport(t.name);
        add("system", `upgrade เป็น ${t.name}`);
      });
    };
    s.io.on("open", onOpen);
    waitForConnect(s).then((socketId) => setId(socketId));
    return () => {
      s.io.off("open", onOpen);
      s.close();
    };
  }, [add]);

  const ask = async (event: "hello" | "ping") => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server (ทำข้อ 2 หรือยัง?)");
      return;
    }
    try {
      const reply = event === "hello" ? await sayHello(socket) : await socket.timeout(2000).emitWithAck("ping");
      add("received", `คำตอบของ ${event}: ${JSON.stringify(reply)}`);
    } catch {
      add("system", `${event}: ไม่มีคำตอบภายใน 2 วินาที`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">04. Socket.IO คืออะไร</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          ที่อยู่: <code>{API_URL}/lesson04</code>
        </p>
        <p>
          socket id (จาก waitForConnect): <strong>{id || "- (ยังไม่ได้ ทำข้อ 2 และ 3 หรือยัง?)"}</strong>
        </p>
        <p>
          transport ตอนนี้: <strong>{transport}</strong>
        </p>
        <div className="flex gap-2">
          <button onClick={() => ask("hello")} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง hello
          </button>
          <button onClick={() => ask("ping")} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง ping
          </button>
        </div>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
