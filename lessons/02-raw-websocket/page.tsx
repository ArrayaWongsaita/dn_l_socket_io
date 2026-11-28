"use client";

import { useEffect, useRef, useState } from "react";
import { EventLog } from "@/components/event-log";
import { useLog } from "@/lib/log";
import { closeSocket, listen, openSocket, sendAndWait } from "./client.ts";

// บท 02: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// กด "เชื่อมต่อ" แล้วดู readyState เปลี่ยน, ส่งข้อความแล้วดู echo กลับมา, และรอดู tick ที่ server ส่งมาเอง
// เปิด DevTools > Network > แท็บ Socket (WS) จะเห็น request 101 และข้อความทุกอันที่วิ่งในสาย
const WS_URL = process.env.NEXT_PUBLIC_LESSON02_WS_URL ?? "ws://localhost:3002";
const STATE_NAMES = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"]; // readyState 0, 1, 2, 3
const [CONNECTING, OPEN, CLOSING, CLOSED] = [0, 1, 2, 3];

export default function RawWebSocketLesson() {
  const socketRef = useRef<WebSocket | null>(null);
  const stopRef = useRef<() => void>(() => {});
  const [state, setState] = useState<number>(CLOSED);
  const [text, setText] = useState("");
  const { entries, add, clear } = useLog();

  useEffect(() => () => socketRef.current?.close(), []);

  const connect = async () => {
    setState(CONNECTING);
    add("system", `กำลังต่อ ${WS_URL} ...`);
    try {
      const socket = await openSocket(WS_URL);
      socketRef.current = socket;
      setState(socket.readyState);
      add("system", "ต่อติดแล้ว (handshake ได้ 101 Switching Protocols)");
      socket.addEventListener("close", (event) => {
        setState(CLOSED);
        add("system", `สายปิดแล้ว code ${event.code}`);
      });
      stopRef.current = listen(socket, (message) => add("received", message));
    } catch (error) {
      setState(CLOSED);
      add("system", `${(error as Error).message} (รัน pnpm dev แล้วหรือยัง?)`);
    }
  };

  const send = async () => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== OPEN) return;
    add("sent", text);
    setText("");
    const started = performance.now();
    await sendAndWait(socket, text);
    add("system", `ได้คำตอบใน ${Math.round(performance.now() - started)} ms`);
  };

  const disconnect = async () => {
    const socket = socketRef.current;
    if (!socket) return;
    setState(CLOSING);
    stopRef.current();
    await closeSocket(socket, "ผู้ใช้กดปิดสาย");
    setState(socket.readyState);
  };

  const open = state === OPEN;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">02. WebSocket ดิบ</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          readyState: <strong>{state} ({STATE_NAMES[state]})</strong>
        </p>
        <div className="flex gap-2">
          <button onClick={connect} disabled={state !== CLOSED} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-40">
            เชื่อมต่อ
          </button>
          <button onClick={disconnect} disabled={!open} className="rounded border border-zinc-400 px-3 py-1 disabled:opacity-40">
            ปิดสาย
          </button>
        </div>
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="พิมพ์ข้อความ" disabled={!open} className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} disabled={!open || !text} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-40">
            ส่ง
          </button>
        </div>
        <p className="text-sm text-zinc-500">server ส่ง welcome ทันทีที่ต่อติด และส่ง tick เองทุก 5 วินาที โดยไม่มีใครถาม</p>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
