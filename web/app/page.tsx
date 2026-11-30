import Link from "next/link";
import { stages } from "@/lib/chapters";

// หน้าแรก: ทุกบทเรียงตามช่วง ทำตามลำดับจากบนลงล่าง
export default function Home() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Socket.IO ทีละขั้น</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          ทำทีละบทตามลำดับ แต่ละบทมีโจทย์อยู่ในโฟลเดอร์ <code>lessons/NN-ชื่อบท/</code> เปิดหน้าบทไว้สองสามแท็บเพื่อดูผล
        </p>
      </div>
      {stages.map((stage) => (
        <section key={stage.name}>
          <h2 className="mb-2 font-medium">{stage.name}</h2>
          <ul className="space-y-1">
            {stage.chapters.map(([folder, title]) => (
              <li key={folder}>
                <Link href={`/lessons/${folder}`} className="text-indigo-600 hover:underline dark:text-indigo-400">
                  {folder.slice(0, 2)}. {title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
