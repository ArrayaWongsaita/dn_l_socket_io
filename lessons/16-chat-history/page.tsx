"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { RequireUser } from "@/components/require-user";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import type { CurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { tokenFor } from "../14-handshake-auth/client.ts";
import { joinRoom, leaveRoom } from "../15-chat-rooms/client.ts";
import { fetchHistory, fetchRooms, mergeById, sendMessage } from "./client.ts";
import type { ChatMessage, RoomName, SavedMessage } from "./server.ts";

// บท 16: หน้าแชทที่มีประวัติ (ไม่ต้องแก้ไฟล์นี้)
// ต้องมี PostgreSQL ในเครื่อง รัน pnpm db:migrate และ pnpm db:seed แล้ว จากนั้นเลือกผู้ใช้ที่บท 14
//   ส่งข้อความใน General (ข้อ 1) แล้วรีเฟรชหน้า หรือเปิดแท็บใหม่: ข้อความเก่ายังอยู่ เพราะโหลดจากฐานข้อมูล (ข้อ 2, 3)
//   เข้าห้อง = เข้าห้องทาง socket ก่อน แล้วค่อยโหลดประวัติ ข้อความที่มาทั้งสองทางตัดตัวซ้ำด้วย id
export default function ChatHistoryLesson() {
  return <RequireUser>{(user) => <ChatHistory user={user} />}</RequireUser>;
}

function ChatHistory({ user }: { user: CurrentUser }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [rooms, setRooms] = useState<RoomName[]>([]);
  const [room, setRoom] = useState<RoomName | null>(null);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [text, setText] = useState("");
  const { entries, add, clear } = useSocketLog(socket);

  // รายชื่อห้องมาจากตาราง Room ทาง REST (ตัวอย่างของบทนี้)
  useEffect(() => {
    fetchRooms(API_URL).then(setRooms, () => add("system", "ขอรายชื่อห้องไม่ได้ (รัน pnpm dev และ pnpm db:seed หรือยัง?)"));
  }, [add]);

  // ต่อ /lesson16 ด้วย token ของผู้ใช้ที่เลือกไว้ (handshake แบบบท 14)
  useEffect(() => {
    const s = io(API_URL + "/lesson16", { auth: { token: tokenFor(user.name) }, autoConnect: false });
    setSocket(s);
    setRoom(null);
    setMessages([]);
    return () => {
      s.close();
      setSocket(null);
    };
  }, [user.name]);

  useEffect(() => {
    if (!socket) return;
    const onConnect = () => setRoom(null); // ต่อใหม่ = socket ใหม่ ยังไม่อยู่ห้องไหน
    // ข้อความที่เก็บแล้วมี id: รวมเข้ารายการ (ตัดตัวซ้ำ) ข้อความของระบบไม่มี id ไม่ถูกเก็บ: ดูได้ใน log ด้านล่าง
    const onMessage = (message: ChatMessage | SavedMessage) => {
      if ("id" in message) setMessages((old) => mergeById(old, [message]).slice(-100));
    };
    const onException = (error: { message?: string }) => add("system", `server ไม่รับ: ${error.message ?? JSON.stringify(error)}`);
    socket.on("connect", onConnect);
    socket.on("chat:message", onMessage);
    socket.on("exception", onException);
    socket.connect(); // ต่อหลังตั้งหูฟังครบแล้ว จึงไม่พลาด connect แรก
    return () => {
      socket.off("connect", onConnect);
      socket.off("chat:message", onMessage);
      socket.off("exception", onException);
    };
  }, [socket, add]);

  // เข้าห้อง: 1) เข้าห้องทาง socket ก่อน ข้อความสดเริ่มมา  2) แล้วค่อยโหลดประวัติ  3) รวมสองทาง ตัดตัวซ้ำด้วย id
  const enter = async (next: RoomName) => {
    if (!socket?.connected) return add("system", "ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)");
    try {
      if (room) await leaveRoom(socket, room);
      setMessages([]);
      const reply = await joinRoom(socket, next);
      setRoom(reply.room);
      const history = await fetchHistory(API_URL, next);
      setMessages((live) => mergeById(history, live));
      add("system", `โหลดประวัติของ ${next} ได้ ${history.length} ข้อความ`);
    } catch (error) {
      add("system", `เข้าห้อง ${next} ไม่ครบ: ${(error as Error).message} (ข้อ 2, 3 ทำหรือยัง?)`);
    }
  };

  const send = async () => {
    if (!socket?.connected || !room) return add("system", "เข้าห้องก่อน แล้วค่อยส่ง");
    const reply = await sendMessage(socket, room, text);
    if (reply.ok) setText("");
    else add("system", `ส่งไม่ได้: ${reply.error} (ข้อ 1 ทำหรือยัง?)`);
  };

  const shown = messages.filter((m) => m.room === room);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">16. ประวัติข้อความ</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">
          แท็บนี้เป็น {user.name} · ห้องตอนนี้: {room ?? "ยังไม่ได้เข้า"}
        </p>
        <div className="flex flex-wrap gap-2">
          {rooms.length === 0 && <span className="text-sm text-zinc-500">- ยังไม่มีรายชื่อห้อง</span>}
          {rooms.map((name) => (
            <button key={name} onClick={() => enter(name)} className={`rounded border px-3 py-1 ${name === room ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 dark:border-zinc-700"}`}>
              # {name}
            </button>
          ))}
        </div>
        <ul className="h-64 space-y-1 overflow-y-auto rounded border border-zinc-200 p-2 text-sm dark:border-zinc-800">
          {shown.length === 0 && <li className="text-zinc-500">- ยังไม่มีข้อความในห้องนี้</li>}
          {shown.map((m) => (
            <li key={m.id}>
              <span className="text-xs text-zinc-400">
                #{m.id} {new Date(m.at).toLocaleString()}
              </span>{" "}
              <span className={`font-medium ${m.from === user.name ? "text-indigo-600" : ""}`}>{m.from}:</span> {m.text}
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={room ? `พิมพ์ข้อความถึง # ${room}` : "เข้าห้องก่อน"} className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700" />
          <button onClick={send} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ส่ง (ข้อ 1)
          </button>
        </div>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
