"use client";

import { API_URL } from "@/lib/config";
import { useLesson } from "./client.ts";

export default function ValidationPipeLesson() {
  const namespace = useLesson((state) => state.namespace);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">31. StandardSchemaValidationPipe: ด่านตรวจของ gateway</h1>
      <p>บทนี้ฝึกฝั่ง server: รัน <code>pnpm chapter 31</code></p>
      <p><code>{API_URL}{namespace}</code></p>
    </div>
  );
}
