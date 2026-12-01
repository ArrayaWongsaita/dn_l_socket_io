"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";

export default function SocketOnLesson() {
  const socket = useLesson((state) => state.socket);
  const connected = useLesson((state) => state.connected);
  const welcome = useLesson((state) => state.welcome);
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
      <h1 className="text-2xl font-semibold">26. client ฟัง event ด้วย socket.on</h1>
      <p>สถานะ: {connected ? "ต่อแล้ว" : "ยังไม่ต่อ"}</p>
      <p>ข้อความต้อนรับ: {welcome || "รอ welcome …"}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
