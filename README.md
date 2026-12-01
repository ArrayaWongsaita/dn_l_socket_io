# Socket.IO ทีละขั้น: จาก WebSocket ถึงแชทจริง (Next.js + NestJS)

คอร์สฝึกมือสำหรับคนที่เขียน **Next.js และ NestJS แบบพื้นฐาน** ได้แล้ว แต่ยังไม่เคยใช้ WebSocket หรือ Socket.IO
เริ่มจากดูว่าทำไม HTTP ธรรมดาทำ real-time ได้ไม่ดี ลองใช้ WebSocket ดิบให้เห็นข้อจำกัด แล้วค่อยใช้ Socket.IO ทีละคำสั่ง จนจบที่แอปแชทที่มีห้อง ระบุตัวตน และเก็บประวัติข้อความ

## สิ่งที่ต้องมี

- แนะนำ Node.js สาย 22 (ตั้งแต่ 22.12) และ pnpm 12 ตรวจด้วย `node -v` และ `pnpm -v` ก่อนติดตั้ง
- PostgreSQL ที่ติดตั้งในเครื่อง (ใช้แค่ตั้งแต่บท 46) เช่น Postgres.app, Homebrew หรือตัวติดตั้งจาก postgresql.org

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

แต่ละบทมี **ข้อเดียว** และไฟล์ที่ต้องแก้คือไฟล์ที่มีบรรทัด 👉 เท่านั้น ส่วน `page.tsx` กับ `check.test.ts` ไม่ต้องเปิดอ่าน

## ดูเฉลย

เฉลยอยู่ที่ branch **`solutions`** (โค้ดครบทุกข้อ ไม่มี 👉) ดูได้โดยไม่ต้องสลับ branch แม้กำลังแก้โจทย์อยู่:

```bash
git fetch origin
git show origin/solutions:lessons/01-fetch/client.ts      # ดูไฟล์เฉลยของบท 01 ทั้งไฟล์
git diff main origin/solutions -- lessons/19-reconnect   # ดูว่าบท 19 ต่างจากโจทย์ตรงไหน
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
| 1. ทำไมต้อง real-time | 01 | `01-fetch` | fetch, await response.json(), GET /time |
|  | 02 | `02-polling` | setInterval, clearInterval, ราคาของ polling |
|  | 03 | `03-ws-open` | new WebSocket, onopen, readyState |
|  | 04 | `04-ws-send` | send, onmessage, close |
|  | 05 | `05-ws-server` | WebSocketServer, on('connection'), send |
|  | 06 | `06-ws-json` | JSON.stringify, JSON.parse, ฟิลด์ type |
|  | 07 | `07-ws-broadcast` | wss.clients, readyState OPEN |
|  | 08 | `08-ws-reconnect` | onclose, ต่อใหม่ด้วยมือ |
| 2. รู้จัก Socket.IO | 09 | `09-what-is-socketio` | ชั้น Engine.IO, polling ก่อน, fetch ไปที่ /socket.io |
|  | 10 | `10-gateway` | @WebSocketGateway, namespace, @Module providers |
|  | 11 | `11-subscribe-message` | @SubscribeMessage, return |
|  | 12 | `12-io-connect` | io(), ที่อยู่ = url + namespace |
|  | 13 | `13-connect-id` | once('connect'), socket.id |
|  | 14 | `14-transports` | socket.io.engine, transport.name, once('upgrade') |
|  | 15 | `15-handle-connection` | handleConnection, OnGatewayConnection |
|  | 16 | `16-handle-disconnect` | handleDisconnect, OnGatewayDisconnect |
|  | 17 | `17-disconnect-reason` | on('disconnect', reason) |
|  | 18 | `18-server-disconnect` | client.disconnect(), @ConnectedSocket |
|  | 19 | `19-reconnect` | reconnection, manager.on('reconnect_attempt') |
|  | 20 | `20-socket-in-store` | autoConnect: false, socket.connect(), zustand store |
|  | 21 | `21-on-off` | socket.on, socket.off(handler) |
|  | 22 | `22-effect-strict-mode` | useEffect, cleanup |
| 3. ส่งข้อความ | 23 | `23-emit` | socket.emit |
|  | 24 | `24-message-body` | @MessageBody |
|  | 25 | `25-client-emit` | client.emit |
|  | 26 | `26-socket-on` | socket.on |
|  | 27 | `27-ack-return` | return เป็นคำตอบของคำถามนั้น |
|  | 28 | `28-emit-with-ack` | emitWithAck |
|  | 29 | `29-ack-timeout` | socket.timeout(ms), ackTimeout |
|  | 30 | `30-dto` | z.object (zod schema) |
|  | 31 | `31-validation-pipe` | @UsePipes(StandardSchemaValidationPipe) |
|  | 32 | `32-ws-exception` | WsException |
|  | 33 | `33-ack-or-error` | emitWithAck catch, event exception |
| 4. ส่งหาหลายคน | 34 | `34-server-emit` | @WebSocketServer, server.emit |
|  | 35 | `35-broadcast` | client.broadcast.emit |
|  | 36 | `36-join-leave` | client.join, client.leave |
|  | 37 | `37-to-room` | server.to(room).emit |
|  | 38 | `38-emit-to-socket` | server.to(socketId).emit |
|  | 39 | `39-namespace-option` | namespace option ของ gateway |
|  | 40 | `40-multi-namespace` | io(url/ns), ที่อยู่ของแต่ละช่อง |
| 5. แชทจริง | 41 | `41-auth-option` | io auth option, socket.handshake.auth |
|  | 42 | `42-server-use` | server.use, next(error) |
|  | 43 | `43-socket-data` | socket.data, on('connect_error') |
|  | 44 | `44-room-join` | room:join, ack ของห้อง |
|  | 45 | `45-chat-send` | chat:send, to(room).emit |
|  | 46 | `46-chat-save` | prisma.message.create |
|  | 47 | `47-chat-history-rest` | @Get, @Param, @Query, prisma.message.findMany |
|  | 48 | `48-chat-history-page` | fetch ประวัติ แล้วรวมกับ chat:message |
|  | 49 | `49-chat-members` | fetchSockets, server.in |
|  | 50 | `50-chat-disconnecting` | disconnecting, socket.rooms |
|  | 51 | `51-chat-rejoin` | rejoin เมื่อ connect อีกครั้ง |

สรุปคำสั่งทั้งหมดในหน้าเดียว: [docs/cheatsheet.md](docs/cheatsheet.md)

## ก่อนบท 46: ฐานข้อมูล

เปิด Postgres ในเครื่อง แล้วแก้ `DATABASE_URL` ใน `.env` ให้เป็น user และรหัสผ่านของเครื่องคุณ (ฐานข้อมูล `socket_io_basic` ไม่ต้องสร้างเอง)

```bash
pnpm db:migrate          # สร้างฐานข้อมูล socket_io_basic และตาราง
pnpm db:seed             # ผู้ใช้ Alice, Bob, Carol, Dave และห้อง General, Random, Tech
```
