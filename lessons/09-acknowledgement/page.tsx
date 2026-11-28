"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { add, askWithTimeout, squareWithCallback } from "./client.ts";
import type { AddReply } from "./server.ts";

// บท 09: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// ใส่ตัวเลขสองตัวแล้วกดถาม: ใน log จะเห็น → math:add แล้วคำตอบ (ack) ของคำถามนั้นตามมา
// ack ไม่ใช่ event ใหม่ จึงไม่ขึ้นใน log เอง หน้านี้เขียนบรรทัด ← ack ... ให้ตอนคำตอบมาถึง
// ปุ่ม math:slow: server ตอบหลัง 1.5 วินาที ลองรอ 1 วินาที (ได้ timeout) กับรอ 3 วินาที (ทัน)
// เปิดสองแท็บแล้วถามพร้อมกัน: แต่ละแท็บได้คำตอบของตัวเองเท่านั้น
export default function AcknowledgementLesson() {
  const [socket] = useState(() => (typeof window === "undefined" ? null : io(API_URL + "/lesson09", { autoConnect: false })));
  const [a, setA] = useState("2");
  const [b, setB] = useState("3");
  const [answer, setAnswer] = useState("-");
  const { entries, add: addLog, clear } = useSocketLog(socket);

  useEffect(() => {
    if (!socket) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  const show = (label: string, reply: unknown) => {
    setAnswer(`${label}: ${JSON.stringify(reply)}`);
    addLog("received", `ack ของ ${label}: ${JSON.stringify(reply)}`);
  };

  const ready = () => {
    if (socket?.connected) return true;
    addLog("system", "ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)");
    return false;
  };

  const askAdd = async (asText = false) => {
    if (!socket || !ready()) return;
    setAnswer("กำลังรอคำตอบ... (ถ้ารอนานไม่มีมา: ทำข้อ 1 และข้อ 2 หรือยัง?)");
    // asText = ส่ง a เป็นข้อความแทนตัวเลข เพื่อดูว่า gateway ตอบ { error } กลับมาไหม
    const first = asText ? (a as unknown as number) : Number(a);
    try {
      show("math:add", await add(socket, first, Number(b)));
    } catch (error) {
      addLog("system", `math:add: ${(error as Error).message}`);
    }
  };

  const askSquare = () => {
    if (!socket || !ready()) return;
    squareWithCallback(socket, Number(a), (reply) => show("math:square", reply));
  };

  const askSlow = async (timeoutMs: number) => {
    if (!socket || !ready()) return;
    setAnswer(`กำลังรอ math:slow ไม่เกิน ${timeoutMs} ms...`);
    try {
      const reply = await askWithTimeout<AddReply>(socket, "math:slow", { a: Number(a), b: Number(b) }, timeoutMs);
      if (reply === "timeout") {
        setAnswer(`math:slow: timeout (รอ ${timeoutMs} ms แล้วไม่มีคำตอบ)`);
        addLog("system", `math:slow: timeout หลัง ${timeoutMs} ms`);
      } else show("math:slow", reply);
    } catch (error) {
      addLog("system", `math:slow: ${(error as Error).message} (ทำข้อ 3 หรือยัง?)`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">09. Acknowledgement</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <input value={a} onChange={(e) => setA(e.target.value)} className="w-20 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <span>+</span>
          <input value={b} onChange={(e) => setB(e.target.value)} className="w-20 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => askAdd()} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ถาม math:add (ข้อ 1-2)
          </button>
          <button onClick={() => askAdd(true)} className="rounded border border-indigo-600 px-3 py-1">
            ส่ง a เป็นข้อความ
          </button>
          <button onClick={askSquare} className="rounded border border-indigo-600 px-3 py-1">
            ยกกำลังสอง a (callback)
          </button>
          <button onClick={() => askSlow(1000)} className="rounded border border-indigo-600 px-3 py-1">
            math:slow รอ 1 วินาที (ข้อ 3)
          </button>
          <button onClick={() => askSlow(3000)} className="rounded border border-indigo-600 px-3 py-1">
            math:slow รอ 3 วินาที
          </button>
        </div>
        <p>
          คำตอบล่าสุด: <strong>{answer}</strong>
        </p>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
