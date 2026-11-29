"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { ADD_TIMEOUT_MS, addNote, likeNote, listNotes, type WsError } from "./client.ts";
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
  const [adding, setAdding] = useState(false);
  const addInFlight = useRef(false);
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

  // cause.pattern บอกได้แค่ชื่อ event ให้ทั้งสองปุ่มส่ง note:add ทีละคำขอ
  const runAdd = async (run: (currentSocket: Socket) => Promise<void>) => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server");
      return;
    }
    if (addInFlight.current) return;
    addInFlight.current = true;
    setAdding(true);
    try {
      await run(socket);
    } finally {
      addInFlight.current = false;
      setAdding(false);
    }
  };

  const send = () => runAdd(async (currentSocket) => {
    const result = await addNote(currentSocket, text);
    if (result.ok) {
      setText("");
      setLastError(null);
      load();
    } else {
      add("system", `ไม่ได้เพิ่มโน้ต: ${result.message}`);
    }
  });

  const sendWrong = () => runAdd(async (currentSocket) => {
    // ตั้งใจส่งผิดกฎเพื่อดู exception ได้แม้ยังไม่ได้ทำ addNote ข้อ 3
    await currentSocket.timeout(ADD_TIMEOUT_MS).emitWithAck("note:add", { text: 42 }).catch(() => {});
  });

  const like = async (id: unknown) => {
    if (!socket?.connected) return;
    try {
      if (await likeNote(socket, id)) load();
      else add("system", "ไม่พบโน้ต");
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
          <button onClick={send} disabled={adding} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">
            เพิ่ม (note:add)
          </button>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <button onClick={sendWrong} disabled={adding} className="underline disabled:opacity-50">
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
