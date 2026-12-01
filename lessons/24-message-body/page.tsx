"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function MessageBodyLesson() {
  const socket = useLesson((state) => state.socket);
  const notes = useLesson((state) => state.notes);
  const [text, setText] = useState("");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL);
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">24. server แกะข้อมูลด้วย @MessageBody</h1>
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="เขียนโน้ต"
          className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
        />
        <button
          className={button}
          onClick={() => {
            useLesson.getState().send(text);
            setText("");
          }}
        >
          ส่ง (note:send)
        </button>
      </div>
      <button className={button} onClick={() => void useLesson.getState().load()}>
        โหลดโน้ตจาก server
      </button>
      <ul className="list-disc pl-5">
        {notes.length === 0 && <li className="text-zinc-500">ยังไม่มีโน้ต</li>}
        {notes.map((note, index) => (
          <li key={index}>{note}</li>
        ))}
      </ul>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
