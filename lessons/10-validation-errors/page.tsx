"use client";

import { useCallback, useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

// บท 10: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เพิ่มโน้ต: ถูกกฎได้ ack แล้วรายการด้านล่างอัปเดต ผิดกฎได้ ← exception ใน log แทน ack
// ลองปุ่ม "ส่งข้อมูลผิด" (ข้อ 1) และส่งโน้ตเดิมซ้ำ (ข้อ 2) แล้วดูกล่องสีแดงกับ log
// เปิดสองแท็บ: exception ไปถึงแค่แท็บที่ส่งผิด อีกแท็บไม่เห็นอะไร
export default function ValidationErrorsLesson() {
  const { socket, text, notes, lastError, start, connect, setText, loadNotes, addNote, sendWrong, likeNote } = useLesson();
  const { entries, add, clear } = useSocketLog(socket);

  // action คืนผลออกมา หน้านี้จึงเป็นที่เดียวที่เขียนข้อความลง log
  const load = useCallback(async () => {
    try {
      await loadNotes();
    } catch {
      add("system", "note:list ไม่ได้ ack (รัน pnpm dev หรือยัง?)");
    }
  }, [loadNotes, add]);

  useEffect(() => start(API_URL), [start]);

  // ต่อหลัง useSocketLog ลงทะเบียนฟัง socket แล้ว และโหลดรายการทุกครั้งที่ต่อติด
  useEffect(() => {
    if (!socket) return;
    const onConnect = () => {
      void load();
    };
    socket.on("connect", onConnect);
    connect();
    return () => {
      socket.off("connect", onConnect);
    };
  }, [socket, load, connect]);

  const send = async () => {
    const result = await addNote(text);
    if (!result) add("system", "ยังไม่ได้ต่อ server");
    else if (result.ok) void load();
    else add("system", `ไม่ได้เพิ่มโน้ต: ${result.message}`);
  };

  const sendInvalid = async () => {
    if (!(await sendWrong())) add("system", "ยังไม่ได้ต่อ server");
  };

  const like = async (id: unknown) => {
    try {
      const note = await likeNote(id);
      if (note) void load();
      else add("system", note === null ? "ไม่พบโน้ต" : "ยังไม่ได้ต่อ server");
    } catch (error) {
      add("system", `note:like ไม่ได้ ack: ${(error as Error).message}`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">10. ข้อมูลผิดและ error</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="เขียนโน้ต (ไม่เกิน 100 ตัว)" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            เพิ่ม (note:add)
          </button>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <button onClick={sendInvalid} className="underline">
            ส่งข้อมูลผิด {"{ text: 42 }"}
          </button>
          <button onClick={() => like("abc")} className="underline">
            ถูกใจ id {"'abc'"} (ผิดกฎของตัวอย่าง)
          </button>
        </div>
        {lastError && (
          <div className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
            <p>
              exception ล่าสุด{lastError.cause ? ` (ของ ${lastError.cause.pattern})` : ""}: <strong>{lastError.message}</strong>
            </p>
          </div>
        )}
        <ul className="space-y-1 text-sm">
          {notes.length === 0 && <li className="text-zinc-500">ยังไม่มีโน้ต (หรือยังไม่ได้ต่อ server)</li>}
          {notes.map((note) => (
            <li key={note.id} className="flex items-center gap-2">
              <span>
                #{note.id} {note.text}
              </span>
              <button onClick={() => like(note.id)} className="text-xs underline">
                ถูกใจ ({note.likes})
              </button>
            </li>
          ))}
        </ul>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
