"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { chapters } from "@/lib/chapters";
import { useCurrentUser } from "@/lib/current-user";

// แถบด้านบน: ลิงก์หนึ่งอันต่อหนึ่งบท และชื่อผู้ใช้ที่เลือกไว้ (ตั้งแต่บท 14)
export function Nav() {
  const pathname = usePathname();
  const user = useCurrentUser();
  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <nav className="mx-auto flex max-w-4xl flex-wrap items-center gap-1 px-4 py-3">
        <Link href="/" className="mr-2 text-sm font-semibold">
          Socket.IO
        </Link>
        {chapters.map((c) => {
          const href = `/lessons/${c.folder}`;
          return (
            <Link
              key={c.folder}
              href={href}
              title={c.title}
              className={`rounded-md px-2 py-1 text-sm font-medium ${
                pathname === href ? "bg-indigo-600 text-white" : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              }`}
            >
              {c.nn}
            </Link>
          );
        })}
        {user && (
          <span className="ml-auto text-sm text-zinc-600 dark:text-zinc-400">
            ผู้ใช้: <strong>{user.name}</strong>
          </span>
        )}
      </nav>
    </header>
  );
}
