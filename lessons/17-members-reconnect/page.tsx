"use client";

import { useEffect, useState, type FormEvent } from "react";
import { EventLog } from "@/components/event-log";
import { RequireUser } from "@/components/require-user";
import { API_URL } from "@/lib/config";
import type { CurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { tokenFor } from "../14-handshake-auth/client.ts";
import { useLesson } from "./client.ts";
import type { RoomName } from "./server.ts";

// บท 17: หน้าแชทสดพร้อมรายชื่อ (ไม่ต้องแก้ไฟล์นี้)
export default function MembersLesson() {
  return <RequireUser>{(user) => <Chat key={user.name} user={user} />}</RequireUser>;
}

function Chat({ user }: { user: CurrentUser }) {
  const {
    socket, connected, rooms, room, members, messages,
    start, connect, loadRooms, changeRoom, send,
  } = useLesson();
  const [text, setText] = useState("");
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    const stop = start(API_URL, tokenFor(user.name));
    const unsubscribe = useLesson.subscribe(async ({ connected }, previous) => {
      if (!connected || previous.connected) return;
      const error = await loadRooms();
      if (error) add("system", error);
    });
    return () => {
      unsubscribe();
      stop();
    };
  }, [user.name, start, loadRooms, add]);

  useEffect(() => {
    if (socket) connect();
  }, [socket, connect]);

  const chooseRoom = async (next: RoomName | null) => {
    const error = await changeRoom(next);
    if (error) add("system", error);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = text.trim();
    const reply = await send(message);
    if (!reply) return;
    if (reply.ok) setText((draft) => draft.trim() === message ? "" : draft);
    else add("system", reply.error);
  };

  const joined = members !== null;
  const canSend = connected && joined;
  const pressedRoom = joined ? room : null;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">17. สมาชิกในห้องและการกลับมา</h1>
      <section className="space-y-4 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500" role="status">
          {user.name} · {connected ? "เชื่อมต่อแล้ว" : "กำลังเชื่อมต่อ"}
          {room && (joined ? ` · อยู่ห้อง ${room}` : ` · ยังไม่ได้กลับเข้า ${room}`)}
        </p>
        <div className="flex flex-wrap gap-2">
          {rooms.map((name) => (
            <button key={name} type="button" aria-pressed={pressedRoom === name} disabled={!connected} onClick={() => chooseRoom(name)} className="rounded border border-zinc-300 px-3 py-1 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white disabled:opacity-50 dark:border-zinc-700">
              # {name}
            </button>
          ))}
          {room && (
            <button type="button" disabled={!connected} onClick={() => chooseRoom(null)} className="rounded border border-zinc-300 px-3 py-1 disabled:opacity-50 dark:border-zinc-700">
              ออกจากห้อง
            </button>
          )}
        </div>
        <p className="text-sm" aria-live="polite">สมาชิกในห้อง: {members?.join(", ") || "—"}</p>
        <ul className="h-64 space-y-1 overflow-y-auto rounded border border-zinc-200 p-2 text-sm dark:border-zinc-800" aria-label="ข้อความสด">
          {messages.length === 0 && <li className="text-zinc-500">ยังไม่มีข้อความ</li>}
          {messages.map((message, index) => (
            <li key={`${message.at}-${index}`}>
              <span className="font-medium">{message.from}:</span> {message.text}
            </li>
          ))}
        </ul>
        <form onSubmit={submit} className="flex gap-2">
          <input aria-label="ข้อความ" disabled={!canSend} value={text} onChange={(event) => setText(event.target.value)} placeholder="พิมพ์ข้อความ" className="min-w-0 flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 disabled:opacity-50 dark:border-zinc-700" />
          <button type="submit" disabled={!canSend || !text.trim()} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">ส่ง</button>
        </form>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
