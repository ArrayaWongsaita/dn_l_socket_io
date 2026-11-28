"use client";

import { useCallback, useRef, useState } from "react";

// หนึ่งบรรทัดในแผง log สีดำใต้ทุกบท
//   sent      → สิ่งที่แท็บนี้ส่งออกไป
//   received  ← สิ่งที่ได้รับกลับมา
//   system    • เหตุการณ์ของการเชื่อมต่อ (ต่อติด, หลุด, error)
export type LogEntry = { id: number; time: string; kind: "sent" | "received" | "system"; text: string };

const MAX_ENTRIES = 200;

// const { entries, add, clear } = useLog()   แล้วเรียก add("sent", "...") เพื่อเพิ่มบรรทัด (บรรทัดใหม่อยู่บนสุด)
export function useLog() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const nextId = useRef(0);
  const add = useCallback((kind: LogEntry["kind"], text: string) => {
    const entry: LogEntry = { id: nextId.current++, time: new Date().toLocaleTimeString(), kind, text };
    setEntries((old) => [entry, ...old].slice(0, MAX_ENTRIES));
  }, []);
  const clear = useCallback(() => setEntries([]), []);
  return { entries, add, clear };
}
