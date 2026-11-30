"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function SocketInStoreLesson() {
  const socket = useLesson((state) => state.socket);
  const status = useLesson((state) => state.status);
  const { entries, clear } = useSocketLog(socket);

  useEffect(() => {
    useLesson.getState().init(API_URL);
    const socket = useLesson.getState().socket;
    return () => {
      socket?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">20. เก็บ socket ไว้ข้าม render</h1>
      <button
        className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50"
        disabled={!socket || status !== "ยังไม่ต่อ"}
        onClick={() => useLesson.getState().connect()}
      >
        ต่อเข้า namespace
      </button>
      <p>สถานะ: {status}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
