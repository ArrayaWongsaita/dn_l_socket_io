"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { RequireUser } from "@/components/require-user";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import type { CurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { tokenFor } from "../14-handshake-auth/client.ts";
import { joinRoom, leaveRoom, listRooms, sendMessage } from "./client.ts";
import type { ChatMessage, RoomName } from "./server.ts";

// บท 15: หน้าห้องแชท (ไม่ต้องแก้ไฟล์นี้)
// เลือกผู้ใช้ที่บท 14 ก่อน แล้วเปิดสามแท็บ: Alice กับ Bob เข้า General, Carol เข้า Random
//   ข้อความของ General ถึงแค่ Alice กับ Bob (ข้อ 1, 2); Carol ส่งเข้า General ไม่ได้เพราะไม่ได้อยู่ห้องนั้น
//   ข้อความยาวเกิน 500 ตัว server ไม่ตอบ ack (ได้ 'exception') sendMessage จึงต้องมีเส้นตาย (ข้อ 3)
export default function ChatRoomsLesson() {
  return <RequireUser>{(user) => <ChatRooms user={user} />}</RequireUser>;
}

function ChatRooms({ user }: { user: CurrentUser }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [rooms, setRooms] = useState<RoomName[]>([]);
  const [room, setRoom] = useState<RoomName | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const { entries, add, clear } = useSocketLog(socket);

  // ต่อ /lesson15 ด้วย token ของผู้ใช้ที่เลือกไว้ (handshake แบบบท 14)
  useEffect(() => {
    const s = io(API_URL + "/lesson15", { auth: { token: tokenFor(user.name) }, autoConnect: false });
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
    const onConnect = () => {
      setRoom(null); // ต่อใหม่ = socket ใหม่ ยังไม่อยู่ห้องไหน
      listRooms(socket).then(setRooms, () => add("system", "ขอรายชื่อห้องไม่ได้"));
    };
    const onMessage = (message: ChatMessage) => setMessages((old) => [...old, message].slice(-50));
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

  // เปลี่ยนห้อง = ออกห้องเดิม แล้วเข้าห้องใหม่ (ทีละห้อง)
  const enter = async (next: RoomName) => {
    if (!socket?.connected) return add("system", "ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง?)");
    try {
      if (room) await leaveRoom(socket, room);
      const reply = await joinRoom(socket, next);
      setRoom(reply.room);
    } catch {
      add("system", `เข้าห้อง ${next} ไม่สำเร็จ (server ไม่ตอบ: ข้อ 1 ทำหรือยัง?)`);
    }
  };

  const send = async () => {
    if (!socket?.connected || !room) return add("system", "เข้าห้องก่อน แล้วค่อยส่ง");
    const reply = await sendMessage(socket, room, text);
    if (reply.ok) setText("");
    else add("system", `ส่งไม่ได้: ${reply.error}`);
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
