"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";
import { ROOMS, type RoomName } from "./rooms.ts";

// บท 12: หน้าห้อง red / blue (ไม่ต้องแก้ไฟล์นี้)
// เปิดสามแท็บ: แท็บ A, B เข้า red แท็บ C เข้า blue แล้วพูดในห้อง red จากแท็บ A
//   ข้อความถึงเฉพาะคนในห้อง red (A, B) C ไม่ได้; ออกจากห้องแล้วก็ไม่ได้อีก
// "ห้องของฉัน" มาจาก ack ของ server: browser มองไม่เห็นห้องของตัวเอง
export default function RoomsLesson() {
  const { socket, myId, rooms, said, join, leave, mine, say } = useLesson();
  const { entries, add, clear } = useSocketLog(socket);
  const [room, setRoom] = useState<RoomName>("red");
  const [text, setText] = useState("");

  // สร้าง socket และติดหูฟังใน store; ตัว cleanup ถูกคืนให้ React
  useEffect(() => useLesson.getState().start(API_URL), []);
  // รอให้ useSocketLog ฟัง socket ตัวนี้ก่อนเปิดสาย
  useEffect(() => {
    if (socket) useLesson.getState().connect();
  }, [socket]);

  const ready = () => {
    if (socket?.connected) return true;
    add("system", "ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)");
    return false;
  };

  const joinRoom = async (name: RoomName) => {
    if (!ready()) return;
    add("received", `ack ของ room:join ${name}: ${JSON.stringify(await join(name))}`);
  };

  const leaveRoom = async (name: RoomName) => {
    if (!ready()) return;
    add("received", `ack ของ room:leave ${name}: ${JSON.stringify(await leave(name))}`);
  };

  const askMine = async () => {
    if (!ready()) return;
    add("received", `ack ของ room:mine: ${JSON.stringify(await mine())}`);
  };

  const speak = async () => {
    if (!ready()) return;
    const reply = await say(room, text);
    if ("error" in reply) add("system", `room:say: ${reply.error}`);
    else setText("");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">12. Rooms</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">เปิดสามแท็บ ให้สองแท็บเข้า red อีกแท็บเข้า blue แล้วพูดในห้อง red (แท็บนี้: {myId || "ยังไม่ต่อ"})</p>
        <div className="flex flex-wrap gap-2">
          {ROOMS.map((name) => (
            <span key={name} className="flex gap-1">
              <button onClick={() => joinRoom(name)} className="rounded bg-indigo-600 px-3 py-1 text-white">
                เข้า {name} (ข้อ 1, 3)
              </button>
              <button onClick={() => leaveRoom(name)} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
                ออก {name}
              </button>
            </span>
          ))}
          <button onClick={askMine} className="rounded border border-zinc-300 px-3 py-1 dark:border-zinc-700">
            ถาม room:mine
          </button>
        </div>
        <p className="text-sm">ห้องของฉัน (จาก ack): {rooms.length ? rooms.join(", ") : "- ยังไม่อยู่ห้องไหน"}</p>
        <div className="flex gap-2">
          <select value={room} onChange={(e) => setRoom(e.target.value as RoomName)} className="rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700">
            {ROOMS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && speak()} placeholder="พิมพ์แล้วพูดในห้อง" className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={speak} className="rounded bg-indigo-600 px-3 py-1 text-white">
            พูด (room:say)
          </button>
        </div>
        <ul className="space-y-1 text-sm">
          {said.length === 0 && <li className="text-zinc-500">- ยังไม่มีข้อความ (room:said ข้อ 2)</li>}
          {said.map((message, i) => (
            <li key={i}>
              <span className={message.room === "red" ? "text-red-600" : "text-blue-600"}>[{message.room}]</span> {message.text}{" "}
              <span className="text-xs text-zinc-500">({message.from === myId ? "แท็บนี้" : message.from.slice(0, 6)})</span>
            </li>
          ))}
        </ul>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
