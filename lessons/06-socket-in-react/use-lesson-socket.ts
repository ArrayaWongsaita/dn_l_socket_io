import { useEffect, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { API_URL } from '@/lib/config';
import { createLessonSocket, startSocket } from './client.ts';

// บท 06: hook ที่หน้าเว็บใช้ (ให้มาแล้ว ไม่ต้องแก้ไฟล์นี้) มันเรียกฟังก์ชันใน client.ts ที่คุณเขียน
export function useLessonSocket(): { socket: Socket | null; connected: boolean; welcomes: string[] } {
  // useState(() => ...) เรียกฟังก์ชันแค่ตอน render แรก: socket จึงถูกสร้างครั้งเดียวต่อ component
  // ตอน Next.js render HTML ฝั่ง server ไม่มี window: ไม่สร้าง socket ที่นั่น
  const [socket] = useState<Socket | null>(() =>
    typeof window === 'undefined' ? null : createLessonSocket(API_URL),
  );
  const [connected, setConnected] = useState(false);
  const [welcomes, setWelcomes] = useState<string[]>([]);

  useEffect(() => {
    if (!socket) return; // ยังไม่มี socket (ทำข้อ 1 หรือยัง?)
    // startSocket คืน cleanup: React เรียกมันตอน component หายไป และตอน Strict Mode ลอง mount ซ้ำ
    return startSocket(socket, {
      onConnect: () => setConnected(true),
      onDisconnect: () => setConnected(false),
      onWelcome: (message) => setWelcomes((list) => [...list, message]),
    });
  }, [socket]);

  return { socket, connected, welcomes };
}
