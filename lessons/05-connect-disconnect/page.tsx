"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { askStatus, watchReconnect, watchStatus } from "./client.ts";
import type { Status } from "./server.ts";

// บท 05: หน้าสถานะของ socket (ไม่ต้องแก้ไฟล์นี้)
// ลองกด "ตัดสายเอง" กับ "ให้ server ตัด" แล้วดู reason ที่ต่างกัน (สองแบบนี้ไม่ต่อใหม่เอง ต้องกด "ต่อใหม่")
// จากนั้นหยุด pnpm dev แล้วเปิดใหม่ (หรือกด save ที่ server.ts): socket หลุดด้วย 'transport close' แล้วต่อใหม่เอง ต่างจากบท 03
// เปิดสองแท็บแล้วกด "ถาม server" จะเห็น id ของทั้งสองแท็บใน online
export default function ConnectDisconnectLesson() {
  // socket หนึ่งตัวต่อหน้า: สร้างครั้งเดียว (ฝั่ง server ของ Next ไม่มี browser จึงเป็น null) และยังไม่ต่อจนกว่าจะเรียก connect()
  const [socket] = useState(() => (typeof window === "undefined" ? null : io(`${API_URL}/lesson05`, { autoConnect: false })));
  const [reports, setReports] = useState<string[]>([]);
  const [status, setStatus] = useState<Status | null>(null);
  const { entries, add, clear } = useSocketLog(socket);

  useEffect(() => {
    if (!socket) return;
    const report = (line: string) => setReports((old) => [line, ...old].slice(0, 8));
    watchStatus(socket, report);
    watchReconnect(socket, report);
    socket.connect();
    return () => {
      // ปิดตัวฟังที่ watchStatus และ watchReconnect ติดไว้ แล้วตัดสาย (บท 06 จะจัดเรื่องนี้ให้เรียบร้อยกว่านี้)
      socket.off("connect").off("disconnect");
      socket.io.off("reconnect_attempt").off("reconnect");
      socket.disconnect();
    };
  }, [socket]);

  const ask = async () => {
    if (!socket?.connected) {
      add("system", "ตอนนี้ไม่ได้ต่ออยู่ กด ต่อใหม่ ก่อน");
      return;
    }
    setStatus(await askStatus(socket));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">05. เชื่อมต่อ ตัดการเชื่อมต่อ และ reconnect</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p>
          ที่อยู่: <code>{API_URL}/lesson05</code>
        </p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => socket?.disconnect()} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ตัดสายเอง
          </button>
          <button onClick={() => socket?.emit("kick-me")} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ให้ server ตัด
          </button>
          <button onClick={() => socket?.connect()} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ต่อใหม่
          </button>
          <button onClick={ask} className="rounded bg-indigo-600 px-3 py-1 text-white">
            ถาม server
          </button>
        </div>
        <div>
          <p className="font-medium">watchStatus และ watchReconnect รายงาน (ข้อ 3 และ 4):</p>
          <ul className="font-mono text-sm">
            {reports.length === 0 && <li className="text-zinc-500">- ยังไม่มี (ทำข้อ 3 หรือยัง?)</li>}
            {reports.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
        {status && (
          <div className="font-mono text-sm">
            <p>online ({status.online.length}): {status.online.join(", ") || "- (ทำข้อ 1 หรือยัง?)"}</p>
            <p>หลุดล่าสุด: {status.left.map((l) => `${l.id} (${l.reason})`).join(", ") || "-"}</p>
          </div>
        )}
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
