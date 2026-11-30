"use client";

import { useEffect } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson } from "./client.ts";
import type { Channel } from "./server.ts";

// บท 13: หน้าสองช่อง ข่าว / กีฬา (ไม่ต้องแก้ไฟล์นี้)
// ค่าและคำสั่งของ socket อยู่ใน store ใน client.ts หน้านี้แค่อ่านค่ามาแสดงและเรียก action
// แท็บนี้ต่อสอง namespace พร้อมกัน: /lesson13-news และ /lesson13-sports (start ข้อ 3)
// ส่ง 'headline' ชื่อเดียวกันจากทั้งสองช่อง แล้วดูว่าข่าวไปลงช่องไหน; เปิดสองแท็บเพื่อดูว่าอีกแท็บได้อะไร
const channels: { key: Channel; title: string; hint: string }[] = [
  { key: "news", title: "ช่องข่าว", hint: "/lesson13-news (ตัวอย่าง NewsGateway)" },
  { key: "sports", title: "ช่องกีฬา", hint: "/lesson13-sports (ข้อ 1-2 SportsGateway)" },
];

export default function NamespacesLesson() {
  const { news, sports, drafts, status, inbox, start, connect, setDraft, send } = useLesson();
  // แผง log ดูช่องข่าว; ข่าวของช่องกีฬาดูใน inbox/status และบรรทัด [sports] ตอนกดส่ง
  const { entries, add, clear } = useSocketLog(news);

  // สร้าง socket สองช่อง (ข้อ 3) แล้วคืน cleanup ให้ React
  useEffect(() => start(API_URL), [start]);

  // รอให้ useSocketLog ติด listener ก่อนเริ่มต่อ
  useEffect(() => {
    if (news) connect();
  }, [news, connect]);

  const submit = (key: Channel) => {
    const text = drafts[key];
    if (!send(key)) {
      add("system", `ช่อง ${key} ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง? ช่องกีฬาต้องทำข้อ 1 ก่อน)`);
      return;
    }
    if (key === "sports") add("sent", `[sports] headline ${JSON.stringify({ text })}`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">13. Namespaces</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">
          แท็บนี้ต่อสองช่องบนสายเดียว: news.io === sports.io → {news && sports ? String(news.io === sports.io) : "-"}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {channels.map((channel) => (
            <div key={channel.key} className="space-y-2 rounded border border-zinc-200 p-2 dark:border-zinc-700">
              <p className="font-medium">{channel.title}</p>
              <p className="text-xs text-zinc-500">
                {channel.hint} · {status[channel.key]}
              </p>
              <div className="flex gap-2">
                <input
                  value={drafts[channel.key]}
                  onChange={(e) => setDraft(channel.key, e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submit(channel.key)}
                  placeholder="พิมพ์หัวข่าว"
                  className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
                />
                <button onClick={() => submit(channel.key)} className="rounded bg-indigo-600 px-3 py-1 text-white">
                  ส่ง (headline)
                </button>
              </div>
              <ul className="space-y-1 text-sm">
                {inbox[channel.key].length === 0 && <li className="text-zinc-500">- ยังไม่มี</li>}
                {inbox[channel.key].map((headline, i) => (
                  <li key={i}>
                    {headline.text} <span className="text-xs text-zinc-500">({headline.from.slice(0, 6)})</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <EventLog entries={entries} onClear={clear} />
    </div>
  );
}
