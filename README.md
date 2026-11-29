# Socket.IO ทีละขั้น: จาก WebSocket ถึงแชทจริง (Next.js + NestJS)

คอร์สฝึกมือสำหรับคนที่เขียน **Next.js และ NestJS แบบพื้นฐาน** ได้แล้ว แต่ยังไม่เคยใช้ WebSocket หรือ Socket.IO
เริ่มจากดูว่าทำไม HTTP ธรรมดาทำ real-time ได้ไม่ดี ลองใช้ WebSocket ดิบให้เห็นข้อจำกัด แล้วค่อยใช้ Socket.IO ทีละคำสั่ง จนจบที่แอปแชทที่มีห้อง ระบุตัวตน และเก็บประวัติข้อความ

## สิ่งที่ต้องมี

- แนะนำ Node.js สาย 22 (ตั้งแต่ 22.12) และ pnpm 12 ตรวจด้วย `node -v` และ `pnpm -v` ก่อนติดตั้ง
- PostgreSQL ที่ติดตั้งในเครื่อง (ใช้แค่ตั้งแต่บท 16) เช่น Postgres.app, Homebrew หรือตัวติดตั้งจาก postgresql.org

## เริ่มต้น

```bash
pnpm install
pnpm setup-check
```

`pnpm setup-check` ต้องผ่านทั้ง 3 ข้อ (Socket.IO, ws, Prisma) ก่อนเริ่มบท 01

เปิดแอปไว้ระหว่างเรียน (API ที่ http://localhost:3001 และเว็บที่ http://localhost:3000):

```bash
cp .env.example .env
pnpm dev
```

## วิธีทำโจทย์

แต่ละบทอยู่ในโฟลเดอร์ `lessons/NN-ชื่อบท/`:

| ไฟล์ | คืออะไร | แก้ไหม |
|---|---|---|
| `server.ts` | ฝั่ง server ของบท (NestJS) | แก้ตามที่โจทย์ระบุ |
| `client.ts` | ฝั่ง client ของบท (ฟังก์ชันที่หน้าเว็บเรียกใช้) | แก้ตามที่โจทย์ระบุ |
| `page.tsx` | หน้าเว็บของบท เปิดที่ `http://localhost:3000/lessons/NN-ชื่อบท` | ไม่ต้องแก้ |
| `check.test.ts` | check ที่ตรวจคำตอบของทุกข้อ | ไม่ต้องแก้ |

1. อ่านคอมเมนต์หัวไฟล์ก่อน: บอกว่าบทนี้ฝึกอะไร พร้อมตัวอย่างหนึ่งอัน
2. โจทย์แต่ละข้อขึ้นต้นด้วย `ข้อ N:` มี `แนวทาง:` เป็นคำใบ้ และมีบรรทัด `todo(N)` ใต้ 👉
3. **ลบ `todo(N)` และโค้ดชั่วคราว** เช่น `void ...` หรือ `return` ที่ให้ค่าจำลอง แล้วเขียนคำตอบ ถ้าโจทย์บอกให้เพิ่ม import หรือ decorator หรือแก้ signature ให้แก้ที่ตำแหน่งนั้นด้วย ข้อที่ยังมี `todo(N)` จะถูกข้าม
4. ดูผลได้สองทาง: เปิดหน้าเว็บของบทไว้สองสามแท็บแล้วดูแผง log สีดำ และรัน check

## รัน check

```bash
pnpm chapter 01    # รัน check ของบท 01
pnpm check         # รัน check ของทุกบท แล้วตรวจ type ทั้งโปรเจกต์
```

อ่านผลแบบนี้:

- `✓ ข้อ 1: ...` ผ่านแล้ว
- `↓ ข้อ 2: ... (ยังไม่ได้ทำ ...)` เป็น **skipped** แปลว่ายังมี `todo(2)` อยู่ ไม่นับว่าผิด
- `× ข้อ 3: ...` ผิด ข้อความใต้ชื่อข้อจะบอกว่าคาดว่าจะได้อะไร และได้อะไรมาจริง

บทที่ยังทำไม่เสร็จไม่ทำให้บทอื่นพัง: แต่ละบทมี server ของตัวเอง และ check ของแต่ละบทเปิดแค่ server ของบทนั้น

## ดูเฉลย

เฉลยอยู่ที่ branch **`solutions`** (โค้ดครบทุกข้อ ไม่มี 👉) ดูได้โดยไม่ต้องสลับ branch แม้กำลังแก้โจทย์อยู่:

```bash
git fetch origin
git show origin/solutions:lessons/01-http-polling/client.ts      # ดูไฟล์เฉลยของบท 01 ทั้งไฟล์
git diff main origin/solutions -- lessons/05-connect-disconnect   # ดูว่าบท 05 ต่างจากโจทย์ตรงไหน
```

เปลี่ยนเลขและชื่อโฟลเดอร์ตามบทที่ต้องการ (ดูตารางด้านล่าง) ถ้าอยากสลับไปทั้ง branch ให้เก็บงานไว้ก่อน:

```bash
git stash
git switch solutions
# ... ดูเสร็จแล้ว
git switch main
git stash pop
```

## เนื้อหา

| ช่วง | บท | โฟลเดอร์ | ฝึกอะไร |
|---|---|---|---|
| 1. ทำไมต้อง real-time | 01 | `01-http-polling` | HTTP request/response และ polling |
| | 02 | `02-raw-websocket` | `new WebSocket`, `onopen`, `onmessage`, `send` |
| | 03 | `03-raw-ws-limits` | ส่ง JSON เอง, broadcast เอง, ไม่มี reconnect |
| 2. รู้จัก Socket.IO | 04 | `04-what-is-socketio` | gateway แรก, `io()`, polling → upgrade |
| | 05 | `05-connect-disconnect` | `handleConnection`, `handleDisconnect`, reconnect |
| | 06 | `06-socket-in-react` | `useEffect`, `on`/`off`, cleanup, Strict Mode |
| 3. ส่งข้อความ | 07 | `07-client-to-server` | `socket.emit`, `@SubscribeMessage` |
| | 08 | `08-server-to-client` | `client.emit`, `socket.on` |
| | 09 | `09-acknowledgement` | return ค่า, `emitWithAck` |
| | 10 | `10-validation-errors` | DTO, `ValidationPipe`, `WsException` |
| 4. ส่งหาหลายคน | 11 | `11-broadcast` | `server.emit`, `client.broadcast.emit` |
| | 12 | `12-rooms` | `join`, `leave`, `to(room).emit` |
| | 13 | `13-namespaces` | แยกช่องทางบน server เดียว |
| 5. แชทจริง | 14 | `14-handshake-auth` | `auth`, `server.use`, `socket.data` |
| | 15 | `15-chat-rooms` | ห้องแชทพร้อม ack |
| | 16 | `16-chat-history` | บันทึกด้วย Prisma, ดึงประวัติ |
| | 17 | `17-members-reconnect` | `fetchSockets`, `disconnecting`, rejoin |

สรุปคำสั่งทั้งหมดในหน้าเดียว: [docs/cheatsheet.md](docs/cheatsheet.md)

## ก่อนบท 16: ฐานข้อมูล

เปิด Postgres ในเครื่อง แล้วแก้ `DATABASE_URL` ใน `.env` ให้เป็น user และรหัสผ่านของเครื่องคุณ (ฐานข้อมูล `socket_io_basic` ไม่ต้องสร้างเอง)

```bash
pnpm db:migrate          # สร้างฐานข้อมูล socket_io_basic และตาราง
pnpm db:seed             # ผู้ใช้ Alice, Bob, Carol, Dave และห้อง General, Random, Tech
```
