"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useCurrentUser, type CurrentUser } from "@/lib/current-user";

// ครอบหน้าของบทด้วยตัวนี้: ถ้ายังไม่ได้เลือกผู้ใช้ จะขึ้นข้อความให้ไปเลือกก่อน
// ถ้าเลือกแล้ว จะ render หน้านั้นพร้อมผู้ใช้
export function RequireUser({ children }: { children: (user: CurrentUser) => ReactNode }) {
  const user = useCurrentUser();
  if (!user) {
    return (
      <p className="rounded-md bg-amber-50 p-4 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
        กรุณา <Link href="/lessons/14-handshake-auth" className="underline">เลือกผู้ใช้</Link> ก่อน (บท 14)
      </p>
    );
  }
  return <>{children(user)}</>;
}
