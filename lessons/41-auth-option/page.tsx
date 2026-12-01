"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function AuthOptionLesson() {
  const socket = useLesson((state) => state.socket);
  const [name, setName] = useState("dao");
  const [answer, setAnswer] = useState("ยังไม่ได้ถาม");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "dao");
    return () => {
      useLesson.getState().socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">40. ส่งชื่อไปกับ handshake</h1>
      <p>ชื่อที่ส่งไปกับ handshake ถึง server ก่อน event แรก</p>
      <div className="flex flex-wrap gap-2">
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
            useLesson.getState().connect(API_URL, name);
          }}
        >
          ต่อด้วยชื่อนี้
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
      <p role="status">ชื่อจาก handshake: {answer}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
