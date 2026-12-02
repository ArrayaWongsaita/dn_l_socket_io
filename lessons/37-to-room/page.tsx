"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useSocketToast } from "@/lib/use-socket-toast";
import { useLesson } from "./client.ts";

export default function ToRoomLesson() {
  const socket = useLesson((state) => state.socket);
  const [roomList, setRoomList] = useState("ยังไม่ได้ดูห้อง");
  const { entries, clear } = useSocketLog(socket);
  useSocketToast(socket, ["joined", "say"]);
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
      <h1 className="text-2xl font-semibold">37. ส่งเข้าห้อง</h1>
      {["red", "blue"].map((room) => (
        <div key={room} className="flex flex-wrap gap-2">
          <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().join(room)}>
            เข้าห้อง {room}
          </button>
          <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().leave(room)}>
            ออกจากห้อง {room}
          </button>
          <button type="button" className={button} disabled={!socket} onClick={() => useLesson.getState().say(room, "hi")}>
            ส่ง hi เข้าห้อง {room}
          </button>
        </div>
      ))}
      <button
        type="button"
        className={button}
        disabled={!socket}
        onClick={() => void useLesson.getState().rooms().then(
          (rooms) => setRoomList(rooms.join(", ") || "ยังไม่ได้เข้าห้อง"),
          () => setRoomList("หมดเวลารอคำตอบ"),
        )}
      >
        ดูห้อง (rooms)
      </button>
      <p role="status">ห้องของฉัน: {roomList}</p>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
