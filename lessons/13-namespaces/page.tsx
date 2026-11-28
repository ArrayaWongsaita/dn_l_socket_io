"use client";

import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { listenHeadlines, openChannels, postHeadline } from "./client.ts";
import type { Channel, Headline } from "./server.ts";

// บท 13: หน้าสองช่อง ข่าว / กีฬา (ไม่ต้องแก้ไฟล์นี้)
// แท็บนี้ต่อสอง namespace พร้อมกัน: /lesson13-news และ /lesson13-sports (openChannels ข้อ 3)
// ส่ง 'headline' ชื่อเดียวกันจากทั้งสองช่อง แล้วดูว่าข่าวไปลงช่องไหน; เปิดสองแท็บเพื่อดูว่าอีกแท็บได้อะไร
const channels: { key: Channel; title: string; hint: string }[] = [
  { key: "news", title: "ช่องข่าว", hint: "/lesson13-news (ตัวอย่าง NewsGateway)" },
  { key: "sports", title: "ช่องกีฬา", hint: "/lesson13-sports (ข้อ 1-2 SportsGateway)" },
];

export default function NamespacesLesson() {
  const [sockets] = useState(() => (typeof window === "undefined" ? null : openChannels(API_URL)));
  const [drafts, setDrafts] = useState<Record<Channel, string>>({ news: "", sports: "" });
  const [status, setStatus] = useState<Record<Channel, string>>({ news: "ยังไม่ต่อ", sports: "ยังไม่ต่อ" });
  const [inbox, setInbox] = useState<Record<Channel, Headline[]>>({ news: [], sports: [] });
  // แผง log ดูช่องข่าว; ของช่องกีฬาเพิ่มเองด้านล่างพร้อมป้าย [sports]
  const { entries, add, clear } = useSocketLog(sockets?.news ?? null);

  useEffect(() => {
    if (!sockets) return;
    const keep = (headline: Headline) => setInbox((old) => ({ ...old, [headline.channel]: [headline, ...old[headline.channel]].slice(0, 6) }));
    const show = (key: Channel, socket: Socket) => () => setStatus((old) => ({ ...old, [key]: socket.connected ? `ต่อแล้ว (${socket.id?.slice(0, 6)})` : "หลุด" }));
    const onNewsStatus = show("news", sockets.news);
    const onSportsStatus = show("sports", sockets.sports);
    const onSportsError = (error: Error) => {
      setStatus((old) => ({ ...old, sports: `ต่อไม่ได้: ${error.message}` }));
      add("system", `[sports] connect_error: ${error.message}`);
    };
    const onSportsNew = (headline: Headline) => add("received", `[sports] headline:new ${JSON.stringify(headline)}`);
    sockets.news.on("connect", onNewsStatus);
    sockets.news.on("disconnect", onNewsStatus);
    sockets.sports.on("connect", onSportsStatus);
    sockets.sports.on("disconnect", onSportsStatus);
    sockets.sports.on("connect_error", onSportsError);
    sockets.sports.on("headline:new", onSportsNew);
    const stopNews = listenHeadlines(sockets.news, keep);
    const stopSports = listenHeadlines(sockets.sports, keep);
    sockets.news.connect();
    sockets.sports.connect();
    return () => {
      stopNews();
      stopSports();
      sockets.news.off("connect", onNewsStatus);
      sockets.news.off("disconnect", onNewsStatus);
      sockets.sports.off("connect", onSportsStatus);
      sockets.sports.off("disconnect", onSportsStatus);
      sockets.sports.off("connect_error", onSportsError);
      sockets.sports.off("headline:new", onSportsNew);
      sockets.news.disconnect();
      sockets.sports.disconnect();
    };
  }, [sockets, add]);

  const send = (key: Channel) => {
    const socket = sockets?.[key];
    if (!socket?.connected) {
      add("system", `ช่อง ${key} ยังไม่ได้ต่อ server (รัน pnpm dev หรือยัง? ช่องกีฬาต้องทำข้อ 1 ก่อน)`);
      return;
    }
    postHeadline(socket, drafts[key]);
    if (key === "sports") add("sent", `[sports] headline ${JSON.stringify({ text: drafts[key] })}`);
    setDrafts((old) => ({ ...old, [key]: "" }));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">13. Namespaces</h1>
      <section className="space-y-3 rounded-lg border border-zinc-300 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-sm text-zinc-500">
          แท็บนี้ต่อสองช่องบนสายเดียว: news.io === sports.io → {sockets ? String(sockets.news.io === sockets.sports.io) : "-"}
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
                  onChange={(e) => setDrafts((old) => ({ ...old, [channel.key]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && send(channel.key)}
                  placeholder="พิมพ์หัวข่าว"
                  className="flex-1 rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
                />
                <button onClick={() => send(channel.key)} className="rounded bg-indigo-600 px-3 py-1 text-white">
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
