"use client";

import { API_URL } from "@/lib/config";
import { useLesson } from "./client.ts";

export default function DtoLesson() {
  const namespace = useLesson((state) => state.namespace);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">30. DTO: กฎของข้อมูลเขียนด้วย zod schema</h1>
      <p>บทนี้ฝึกฝั่ง server: รัน <code>pnpm chapter 30</code></p>
      <p><code>{API_URL}{namespace}</code></p>
    </div>
  );
}
