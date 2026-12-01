import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import { Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: "Socket.IO ทีละขั้น",
  description: "เรียน WebSocket และ Socket.IO ด้วย Next.js และ NestJS",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-100">
        <Nav />
        <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
