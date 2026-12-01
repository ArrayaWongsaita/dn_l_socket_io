"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function SocketDataLesson() {
  const socket = useLesson((state) => state.socket);
  const connected = useLesson((state) => state.connected);
  const error = useLesson((state) => state.error);
  const [token, setToken] = useState("secret");
  const [name, setName] = useState("dao");
  const [answer, setAnswer] = useState("ยังไม่ได้ถาม");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "secret", "dao");
    return () => {
      useLesson.getState().socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">43. socket.data และ connect_error</h1>
      <p>middleware เก็บชื่อไว้ใน socket.data และบอกเหตุผลที่ปฏิเสธผ่าน connect_error</p>
      <div className="flex flex-wrap gap-2">
        <input
          value={token}
          onChange={(event) => setToken(event.target.value)}
          placeholder="token"
          className="rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
        />
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="ชื่อเล่น"
          className="rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
        />
        <button
          type="button"
          className={button}
          onClick={() => {
            setAnswer("ยังไม่ได้ถาม");
            useLesson.getState().connect(API_URL, token, name);
          }}
        >
          ต่อด้วยค่านี้
        </button>
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().ask().then(setAnswer, () => setAnswer("หมดเวลารอคำตอบ"))}
        >
          ถาม whoami
        </button>
      </div>
      <p role="status">สถานะ: {connected ? "ต่อแล้ว" : error ? `ไม่ผ่าน: ${error}` : "ยังไม่ต่อ"}</p>
      <p role="status">ชื่อจาก socket.data: {answer}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
