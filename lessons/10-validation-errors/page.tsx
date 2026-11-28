"use client";

import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { addNote, likeNote, listNotes, type WsError } from "./client.ts";
import type { Note } from "./server.ts";

// บท 10: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// เพิ่มโน้ต: ถูกกฎได้ ack (← note:add ...) ผิดกฎได้ ← exception แทน ไม่มี ack
// ลองปุ่ม "ส่งข้อมูลผิด" (ข้อ 1) และส่งโน้ตเดิมซ้ำ (ข้อ 2) แล้วดูกล่องสีแดงกับ log
// เปิดสองแท็บ: exception ไปถึงแค่แท็บที่ส่งผิด อีกแท็บไม่เห็นอะไร
export default function ValidationErrorsLesson() {
  const [socket] = useState(() => (typeof window === "undefined" ? null : io(API_URL + "/lesson10", { autoConnect: false })));
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [lastError, setLastError] = useState<WsError | null>(null);
  const { entries, add, clear } = useSocketLog(socket);

  const load = useCallback(async () => {
    if (!socket?.connected) return;
    try {
      setNotes(await listNotes(socket));
    } catch {
      add("system", "note:list ไม่ได้ ack (รัน pnpm dev หรือยัง?)");
    }
  }, [socket, add]);

  useEffect(() => {
    if (!socket) return;
    const onConnect = () => load();
    const onException = (error: WsError) => setLastError(error);
    socket.on("connect", onConnect);
    socket.on("exception", onException);
    socket.connect();
    return () => {
      socket.off("connect", onConnect);
      socket.off("exception", onException);
      socket.disconnect();
    };
  }, [socket, load]);

  const send = async () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server");
      return;
    }
    const result = await addNote(socket, text);
    if (result.ok) {
      setText("");
      setLastError(null);
      load();
    } else {
      add("system", `ไม่ได้เพิ่มโน้ต: ${result.message}`);
    }
  };

  const sendWrong = () => {
    // ส่ง text เป็นตัวเลข ไม่ผ่าน addNote: ตั้งใจให้ผิดกฎของ CreateNoteDto (ข้อ 1)
    socket?.emit("note:add", { text: 42 });
  };

  const like = async (id: unknown) => {
    if (!socket?.connected) return;
    try {
      await likeNote(socket, id);
      load();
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
          <button onClick={sendWrong} className="underline">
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
