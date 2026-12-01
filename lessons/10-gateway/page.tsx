"use client";

import { API_URL } from "@/lib/config";

export default function GatewayLesson() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">10. gateway แรก</h1>
      <p>บทนี้ฝึกฝั่ง server: รัน <code>pnpm chapter 10</code></p>
      <p><code>{API_URL}/lesson10</code></p>
    </div>
  );
}
