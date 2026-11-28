"use client";

import { useEffect } from "react";
import type { Socket } from "socket.io-client";
import { useLog } from "./log";

// เฝ้าดู socket.io socket แล้วบันทึกทุกอย่างที่วิ่งผ่านสาย ลงแผง log โดยไม่ต้องเขียนโค้ดเพิ่ม
//   sent      = event ที่แท็บนี้ emit      (socket.onAnyOutgoing)
//   received  = event ที่ server ส่งมา     (socket.onAny)
//   system    = connect / disconnect / connect_error (สามตัวนี้ onAny จับไม่ได้)
export function useSocketLog(socket: Socket | null) {
  const { entries, add, clear } = useLog();

  useEffect(() => {
    if (!socket) return;
    const show = (event: string, args: unknown[]) => `${event} ${args.map((a) => JSON.stringify(a)).join(" ")}`.trim();
    const onConnect = () => add("system", `connect (socket id ${socket.id})`);
    const onDisconnect = (reason: string) => add("system", `disconnect: ${reason}`);
    const onError = (error: Error) => add("system", `connect_error: ${error.message}`);
    const onReceived = (event: string, ...args: unknown[]) => add("received", show(event, args));
    const onSent = (event: string, ...args: unknown[]) => add("sent", show(event, args));

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onError);
    socket.onAny(onReceived);
    socket.onAnyOutgoing(onSent);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onError);
      socket.offAny(onReceived);
      socket.offAnyOutgoing(onSent);
    };
  }, [socket, add]);

  return { entries, add, clear };
}
