"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function ClientEmitLesson() {
  const socket = useLesson((state) => state.socket);
  const { entries, clear } = useSocketLog(socket);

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
      <h1 className="text-2xl font-semibold">25. server ส่ง event หา client</h1>
      <p className="text-zinc-600 dark:text-zinc-400">ต่อแล้ว server จะส่ง welcome มาหาแท็บนี้ ดูได้ใน Event log</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
