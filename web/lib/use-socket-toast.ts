"use client";

import { useEffect } from "react";
import type { Socket } from "socket.io-client";
import { toast } from "sonner";

// แสดง toast ทุกครั้งที่ server ส่ง event ที่ระบุมาถึงแท็บนี้ (ใช้ให้เห็นภาพว่าแท็บไหนได้รับ)
//   useSocketToast(socket, ["shout"])  = เด้ง toast เมื่อได้รับ event shout
export function useSocketToast(socket: Socket | null, events: string[]) {
  const key = events.join(",");

  useEffect(() => {
    if (!socket) return;
    const names = key.split(",");
    const onAny = (event: string, ...args: unknown[]) => {
      if (!names.includes(event)) return;
      toast(`ได้รับ ${event}`, {
        description: args.map((arg) => (typeof arg === "string" ? arg : JSON.stringify(arg))).join(" "),
      });
    };
    socket.onAny(onAny);
    return () => {
      socket.offAny(onAny);
    };
  }, [socket, key]);
}
