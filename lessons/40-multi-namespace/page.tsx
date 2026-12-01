"use client";

import { useEffect, useState } from "react";
import { EventLog } from "@/components/event-log";
import { API_URL } from "@/lib/config";
import { useSocketLog } from "@/lib/use-socket-log";
import { useLesson, type Channel } from "./client.ts";

export default function MultiNamespaceLesson() {
  const news = useLesson((state) => state.news);
  const sports = useLesson((state) => state.sports);
  const [answers, setAnswers] = useState<Record<Channel, string>>({ news: "ยังไม่ได้ถาม", sports: "ยังไม่ได้ถาม" });
  const newsLog = useSocketLog(news);
  const sportsLog = useSocketLog(sports);
  const same = news !== null && sports !== null && news.io === sports.io;
  const button = "rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50";

  useEffect(() => {
    useLesson.getState().connectBoth(API_URL);
    return () => {
      useLesson.getState().news?.disconnect();
      useLesson.getState().sports?.disconnect();
      useLesson.setState(useLesson.getInitialState(), true);
    };
  }, []);

  const ask = (channel: Channel) =>
    void useLesson.getState().who(channel).then(
      (text) => setAnswers((old) => ({ ...old, [channel]: text })),
      () => setAnswers((old) => ({ ...old, [channel]: "หมดเวลารอคำตอบ" })),
    );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">40. ต่อหลายช่องในสายเดียว</h1>
      <p>ช่อง news: <code>/lesson40</code> · ช่อง sports: <code>/lesson40/sports</code></p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!news} onClick={() => ask("news")}>
          ถาม who ที่ news
        </button>
        <button type="button" className={button} disabled={!sports} onClick={() => ask("sports")}>
          ถาม who ที่ sports
        </button>
      </div>
      <p role="status">news: {answers.news} · sports: {answers.sports}</p>
      <p>ใช้สายเดียวกัน (news.io === sports.io): {String(same)}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-1 text-sm text-zinc-500">log ของช่อง news</p>
          <EventLog entries={newsLog.entries} onClear={newsLog.clear} />
        </div>
        <div>
          <p className="mb-1 text-sm text-zinc-500">log ของช่อง sports</p>
          <EventLog entries={sportsLog.entries} onClear={sportsLog.clear} />
        </div>
      </div>
    </div>
  );
}
