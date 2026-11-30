"use client";

import { useCallback, useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 07: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// พิมพ์โน้ตแล้วกดส่ง: ใน log จะเห็น → note:send แต่ไม่มี ← กลับมา (บทนี้ server ยังไม่ตอบ)
// ผลดูได้สองที่: terminal ของ API (Logger บอกว่าเก็บโน้ตแล้ว) และปุ่ม "ดูโน้ตบน server" (GET /lesson07/notes)
// เปิดสองแท็บ: ส่งจากแท็บหนึ่ง แล้วกดดูโน้ตในอีกแท็บ (อีกแท็บไม่รู้เองจนกว่าจะถาม: บท 08 จะให้ server ส่งมาบอก)
export default function ClientToServerLesson() {
  const { socket, text, board, prepare, connect, loadNotes, typing, sendNote, clearNotes } =
    useLesson();
  const { entries, add, clear } = useSocketLog(socket);

  const load = useCallback(async () => {
    await loadNotes(API_URL);
    const { error } = useLesson.getState();
    if (error) add("system", error);
  }, [add, loadNotes]);

  useEffect(() => {
    const stop = prepare(API_URL);
    void load();
    return stop;
  }, [prepare, load]);

  // รอให้ useSocketLog ติด listener ก่อนเริ่มต่อ
  useEffect(() => {
    if (socket) connect();
  }, [socket, connect]);

  const send = () => {
    if (!sendNote()) add("system", "ยังไม่ได้ต่อ server");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">07. Client ส่งหา Server</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex gap-2">
          <input value={text} onChange={(e) => typing(e.target.value)} placeholder="เขียนโน้ต" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง (note:send)
          </button>
        </div>
        <p className="text-sm text-zinc-500">ส่งแล้วไม่มีอะไรตอบกลับ ถ้าโน้ตไม่ขึ้น: ทำข้อ 1 (server) และข้อ 3 (sendNote) หรือยัง?</p>
        <div className="flex gap-2 text-sm">
          <button onClick={load} className="underline">
            ดูโน้ตบน server (GET)
          </button>
          <button onClick={clearNotes} className="underline">
            ล้างโน้ตทั้งหมด (note:clear)
          </button>
        </div>
        {board && (
          <div className="space-y-1 text-sm">
            <p>
              พิมพ์ล่าสุด (ข้อ 2): <strong>{board.lastTyping ?? "-"}</strong> {board.lastTyping === socket?.id && "(แท็บนี้)"}
            </p>
            <ul className="list-disc pl-5">
              {board.notes.length === 0 && <li className="text-zinc-500">ยังไม่มีโน้ต</li>}
              {board.notes.map((note) => (
                <li key={note.id}>
                  #{note.id} {note.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
