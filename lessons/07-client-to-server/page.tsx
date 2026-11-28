"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { clearNotes, fetchNotes, sendNote } from "./client.ts";
import type { NoteBoard } from "./server.ts";

// บท 07: หน้าเว็บของบท (ไม่ต้องแก้ไฟล์นี้)
// พิมพ์โน้ตแล้วกดส่ง: ใน log จะเห็น → note:send แต่ไม่มี ← กลับมา (บทนี้ server ยังไม่ตอบ)
// ผลดูได้สองที่: terminal ของ API (Logger บอกว่าเก็บโน้ตแล้ว) และปุ่ม "ดูโน้ตบน server" (GET /lesson07/notes)
// เปิดสองแท็บ: ส่งจากแท็บหนึ่ง แล้วกดดูโน้ตในอีกแท็บ (อีกแท็บไม่รู้เองจนกว่าจะถาม: บท 08 จะให้ server ส่งมาบอก)
export default function ClientToServerLesson() {
  const [socket] = useState(() => (typeof window === "undefined" ? null : io(API_URL + "/lesson07", { autoConnect: false })));
  const [text, setText] = useState("");
  const [board, setBoard] = useState<NoteBoard | null>(null);
  const lastTypingSent = useRef(0);
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    if (!socket) return;
    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  const load = useCallback(async () => {
    try {
      setBoard(await fetchNotes(API_URL));
    } catch {
      add("system", "GET /lesson07/notes ไม่สำเร็จ (รัน pnpm dev หรือยัง?)");
    }
  }, [add]);

  useEffect(() => {
    load();
  }, [load]);

  const typing = (value: string) => {
    setText(value);
    // บอก server ว่ากำลังพิมพ์ ไม่เกินทุก 2 วินาที (ไม่อย่างนั้นส่งทุกตัวอักษร)
    if (socket?.connected && Date.now() - lastTypingSent.current > 2000) {
      lastTypingSent.current = Date.now();
      socket.emit("note:typing");
    }
  };

  const send = () => {
    if (!socket?.connected) {
      add("system", "ยังไม่ได้ต่อ server");
      return;
    }
    sendNote(socket, text);
    setText("");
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
          <button onClick={() => socket?.connected && clearNotes(socket)} className="underline">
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
