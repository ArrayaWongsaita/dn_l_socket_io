"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { RequireUser } from "@/components/require-user";
import { API_URL } from "@/lib/config";
import type { CurrentUser } from "@/lib/current-user";
import { useSocketLog } from "@/lib/use-socket-log";
import { tokenFor } from "../14-handshake-auth/client.ts";
import { ACK_TIMEOUT_MS, joinRoom, leaveRoom, listRooms } from "../15-chat-rooms/client.ts";
import { keepRoom, watchMembers } from "./client.ts";
import type { ChatMessage, RoomName, SendReply } from "./server.ts";

// บท 17: หน้าแชทสดพร้อมรายชื่อ (ไม่ต้องแก้ไฟล์นี้)
export default function MembersLesson() {
  return <RequireUser>{(user) => <Chat key={user.name} user={user} />}</RequireUser>;
}

function Chat({ user }: { user: CurrentUser }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [rooms, setRooms] = useState<RoomName[]>([]);
  const [room, setRoom] = useState<RoomName | null>(null);
  const [joined, setJoined] = useState(false);
  const [changingRoom, setChangingRoom] = useState(false);
  const [members, setMembers] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const currentRoom = useRef<RoomName | null>(null);
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    const next = io(API_URL + "/lesson17", { auth: { token: tokenFor(user.name) }, autoConnect: false });
    setSocket(next);
    return () => { next.close(); };
  }, [user.name]);

  useEffect(() => {
    if (!socket) return;
    let active = true;
    const onConnect = () => {
      setConnected(true);
      listRooms(socket).then(
        (names) => { if (active && socket.connected) setRooms(names); },
        () => { if (active && socket.connected) add("system", "ขอรายชื่อห้องไม่ได้"); },
      );
    };
    const onDisconnect = () => {
      setConnected(false);
      setJoined(false);
      setMembers([]);
    };
    const onMessage = (message: ChatMessage) => {
      if (message.room === currentRoom.current) {
        setMessages((old) => [...old.slice(-99), message]);
      }
    };
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("chat:message", onMessage);
    const stopMembers = watchMembers(socket, ({ room: updatedRoom, members: names }) => {
      if (updatedRoom === currentRoom.current) {
        setMembers(names);
        setJoined(true);
      }
    });
    const stopKeepingRoom = keepRoom(socket, () => currentRoom.current);
    socket.connect();

    return () => {
      active = false;
      stopKeepingRoom();
      stopMembers();
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("chat:message", onMessage);
    };
  }, [socket, add]);

  const changeRoom = async (next: RoomName | null) => {
    if (!socket?.connected || changingRoom || (joined && next === currentRoom.current)) return;
    setChangingRoom(true);
    try {
      const previous = currentRoom.current;
      if (previous && previous !== next) await leaveRoom(socket, previous);
      currentRoom.current = next;
      setRoom(next);
      setJoined(false);
      setMembers([]);
      if (previous !== next) setMessages([]);
      if (next) {
        if (socket.connected) await joinRoom(socket, next);
      }
    } catch {
      add("system", "เปลี่ยนห้องไม่สำเร็จ ลองอีกครั้งเมื่อเชื่อมต่อแล้ว");
    } finally {
      setChangingRoom(false);
    }
  };

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = text.trim();
    if (!socket?.connected || !room || !joined || changingRoom || !message) return;
    try {
      const reply: SendReply = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck("chat:send", { room, text: message });
      if (reply.ok) setText((draft) => draft.trim() === message ? "" : draft);
      else add("system", reply.error);
    } catch {
      add("system", "ไม่เห็นคำตอบจาก server");
    }
  };

  const canSend = connected && joined && !changingRoom;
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
            <button key={name} type="button" aria-pressed={pressedRoom === name} disabled={!connected || changingRoom} onClick={() => changeRoom(name)} className="rounded border border-zinc-300 px-3 py-1 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white disabled:opacity-50 dark:border-zinc-700">
              # {name}
            </button>
          ))}
          {room && (
            <button type="button" disabled={!connected || changingRoom} onClick={() => changeRoom(null)} className="rounded border border-zinc-300 px-3 py-1 disabled:opacity-50 dark:border-zinc-700">
              ออกจากห้อง
            </button>
          )}
        </div>
        <p className="text-sm" aria-live="polite">สมาชิกในห้อง: {members.join(", ") || "—"}</p>
        <ul className="h-64 space-y-1 overflow-y-auto rounded border border-zinc-200 p-2 text-sm dark:border-zinc-800" aria-label="ข้อความสด">
          {messages.length === 0 && <li className="text-zinc-500">ยังไม่มีข้อความ</li>}
          {messages.map((message, index) => (
            <li key={`${message.at}-${index}`}>
              <span className="font-medium">{message.from}:</span> {message.text}
            </li>
          ))}
        </ul>
        <form onSubmit={send} className="flex gap-2">
          <input aria-label="ข้อความ" disabled={!canSend} value={text} onChange={(event) => setText(event.target.value)} placeholder="พิมพ์ข้อความ" className="min-w-0 flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 disabled:opacity-50 dark:border-zinc-700" />
          <button type="submit" disabled={!canSend || !text.trim()} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50">ส่ง</button>
        </form>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
