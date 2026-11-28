import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

// หน้าเว็บของแต่ละบทอยู่ใน ../lessons/NN-ชื่อบท/page.tsx (นอกโฟลเดอร์ web)
// จึงตั้ง root ของ Turbopack ไว้ที่โฟลเดอร์ playground เพื่อให้มันคอมไพล์ไฟล์เหล่านั้นได้
const nextConfig: NextConfig = {
  turbopack: {
    root: fileURLToPath(new URL("..", import.meta.url)),
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
