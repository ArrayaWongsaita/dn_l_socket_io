"use client";

import { useEffect } from "react";
import { RequireUser } from "@/components/require-user";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import type { CurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { tokenFor } from "../14-handshake-auth/client.ts";
import { useLesson } from "./client.ts";
import type { RoomName } from "./server.ts";

// บท 15: หน้าห้องแชท (ไม่ต้องแก้ไฟล์นี้)
// เลือกผู้ใช้ที่บท 14 ก่อน แล้วเปิดสามแท็บ: Alice กับ Bob เข้า General, Carol เข้า Random
//   ข้อความของ General ถึงแค่ Alice กับ Bob (ข้อ 1, 2); Carol ส่งเข้า General ไม่ได้เพราะไม่ได้อยู่ห้องนั้น
//   ข้อความยาวเกิน 500 ตัว server ไม่ตอบ ack (ได้ 'exception') sendMessage จึงต้องมีเส้นตาย (ข้อ 3)
export default function ChatRoomsLesson() {
  return <RequireUser>{(user) => <ChatRooms user={user} />}</RequireUser>;
}

function ChatRooms({ user }: { user: CurrentUser }) {
  const { socket, rooms, room, messages, text, start, connect, listRooms, enterRoom, setText, sendMessage } =
    useLesson();
  const { entries, add, clear } = useSocketLog(socket);
  const name = user.name;

  useEffect(() => start(API_URL, tokenFor(name)), [start, name]);

  // เปิดสายหลัง useSocketLog เริ่มฟังแล้ว และให้หน้าเป็นคนเขียนข้อความลง log
  useEffect(() => {
    if (!socket) return;
    const onConnect = () => {
      void listRooms().catch(() => add("system", "ขอรายชื่อห้องไม่ได้"));
    };
    const onException = (error: { message?: string }) =>
      add("system", `server ไม่รับ: ${error.message ?? JSON.stringify(error)}`);
    socket.on("connect", onConnect);
    socket.on("exception", onException);
    connect();
    return () => {
      socket.off("connect", onConnect);
      socket.off("exception", onException);
    };
  }, [socket, add, connect, listRooms]);

  const enter = async (next: RoomName) => {
    const reply = await enterRoom(next);
    if (!reply.ok) add("system", reply.error);
  };

  const send = async () => {
    const reply = await sendMessage();
    if (!reply) add("system", "เข้าห้องก่อน แล้วค่อยส่ง");
    else if (!reply.ok) add("system", `ส่งไม่ได้: ${reply.error}`);
  };

  const shown = messages.filter((m) => m.room === room);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">15. ห้องแชท</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">
          แท็บนี้เป็น {user.name} · ห้องตอนนี้: {room ?? "ยังไม่ได้เข้า"}
        </p>
        <div className="flex flex-wrap gap-2">
          {rooms.length === 0 && <span className="text-sm text-zinc-500">- ยังไม่มีรายชื่อห้อง (ต่อ server อยู่)</span>}
          {rooms.map((name) => (
            <button key={name} onClick={() => enter(name)} className={`rounded border px-3 py-1 ${name === room ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}>
              # {name}
            </button>
          ))}
        </div>
        <ul className="h-64 space-y-1 overflow-y-auto rounded border border-zinc-200 p-2 text-sm dark:border-zinc-800">
          {shown.length === 0 && <li className="text-zinc-500">- ยังไม่มีข้อความในห้องนี้</li>}
          {shown.map((m, i) => (
            <li key={i} className={m.from === "ระบบ" ? "text-zinc-500 italic" : ""}>
              <span className="text-xs text-zinc-400">{new Date(m.at).toLocaleTimeString()}</span>{" "}
              <span className={`font-medium ${m.from === user.name ? "text-indigo-600" : ""}`}>{m.from}:</span> {m.text}
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={room ? `พิมพ์ข้อความถึง # ${room}` : "เข้าห้องก่อน"} className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง (ข้อ 3)
          </button>
        </div>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
