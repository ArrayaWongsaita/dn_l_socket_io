import type { LogEntry } from "@/lib/log";

const arrow = { sent: "→", received: "←", system: "•" } as const;
const color = { sent: "text-sky-300", received: "text-green-300", system: "text-amber-300" } as const;

// แผงสีดำใต้ทุกบท: → แท็บนี้ส่งอะไรออกไป, ← ได้รับอะไรกลับมา, • การเชื่อมต่อเป็นอย่างไร (บรรทัดใหม่อยู่บนสุด)
export function EventLog({ entries, onClear }: { entries: LogEntry[]; onClear?: () => void }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-medium">Event log</h2>
        {onClear && (
          <button onClick={onClear} className="text-sm text-zinc-500 hover:underline">
            ล้าง log
          </button>
        )}
      </div>
      <ul className="min-h-24 space-y-1 rounded-lg bg-zinc-900 p-3 font-mono text-sm">
        {entries.length === 0 && <li className="text-zinc-500">ยังไม่มีอะไร...</li>}
        {entries.map((e) => (
          <li key={e.id} className={color[e.kind]}>
            <span className="text-zinc-500">{e.time}</span> {arrow[e.kind]} {e.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
