"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson, type Channel } from "./client.ts";

export default function NamespaceOptionLesson() {
  const socket = useLesson((state) => state.socket);
  const [channel, setChannel] = useState<Channel>("news");
  const [answer, setAnswer] = useState("ยังไม่ได้ถาม");
  const { entries, clear } = useSocketLog(socket);
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connect(API_URL, "news");
    return () => {
      useLesson.getState().socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  const pick = (next: Channel) => {
    setChannel(next);
    setAnswer("ยังไม่ได้ถาม");
    useLesson.getState().connect(API_URL, next);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">38. แยกช่องด้วย namespace</h1>
      <p>ช่อง news: <code>/lesson38</code> · ช่อง sports: <code>/lesson38/sports</code></p>
      <div className="flex flex-wrap gap-2">
        {(["news", "sports"] as Channel[]).map((name) => (
          <button key={name} type="button" className={button} onClick={() => pick(name)}>
            ต่อช่อง {name}
          </button>
        ))}
        <button
          type="button"
          className={button}
          disabled={!socket}
          onClick={() => void useLesson.getState().ask().then(setAnswer, () => setAnswer("หมดเวลารอคำตอบ"))}
        >
          ถาม who
        </button>
      </div>
      <p role="status">ช่อง {channel} — คำตอบ: {answer}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
