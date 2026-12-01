# Socket.IO cheatsheet

สรุปคำสั่งของทุกบทในหน้าเดียว ตัวเลขท้ายแถวคือบทที่สอนคำสั่งนั้น (โฟลเดอร์ `lessons/NN-...`)

## ใครได้รับอะไร

| เขียนฝั่ง server | ใครได้รับ | บท |
|---|---|---|
| `client.emit('event', data)` | แท็บเดียวที่ถูกเรียก | 25 |
| `this.server.emit('event', data)` | ทุกแท็บใน namespace | 34 |
| `client.broadcast.emit('event', data)` | ทุกแท็บยกเว้นคนส่ง | 35 |
| `this.server.to(room).emit('event', data)` | ทุกแท็บในห้อง | 37 |
| `return value` ใน handler | คนที่ถาม (ack ของคำถามนั้น) | 27 |

## ฝั่ง browser (`socket.io-client`)

| คำสั่ง | ทำอะไร | บท |
|---|---|---|
| `fetch(url)` | ถามครั้งเดียว ได้คำตอบครั้งเดียว | 1 |
| `setInterval(fn, ms)` | ถามซ้ำทุก N ms (polling) | 2 |
| `new WebSocket(url)` | เปิดสายค้างไว้ | 3 |
| `ws.send(text)` / `ws.onmessage` | ส่งและรับข้อความบนสาย WebSocket | 4 |
| `JSON.stringify` / `JSON.parse` | แปลง object ไปมากับ string ในสาย | 6 |
| `ws.onclose` | รู้ว่าสายหลุด (ต่อใหม่ต้องสั่งเอง) | 8 |
| `io(url + '/namespace')` | ต่อเข้า namespace | 12, 40 |
| `socket.once('connect', fn)` / `socket.id` | รู้ว่าต่อติดและอ่านรหัสสาย | 13 |
| `socket.io.engine.once('upgrade', fn)` | ดูว่าเปลี่ยนจาก polling เป็น WebSocket | 14 |
| `socket.on('disconnect', (reason) => …)` | รู้ว่าสายหลุดเพราะอะไร | 17 |
| `socket.io.on('reconnect_attempt', fn)` | นับการพยายามต่อใหม่ (Socket.IO ต่อใหม่ให้เอง) | 19 |
| `io(url, { autoConnect: false })` + `socket.connect()` | สร้างก่อน ต่อทีหลัง | 20 |
| `socket.on(event, handler)` / `socket.off(event, handler)` | ติดและถอด listener | 21, 26 |
| `useEffect(() => { …; return cleanup }, [])` | เริ่มและเก็บกวาดตามวงจรชีวิตของ component | 22 |
| `socket.emit('event', data)` | ส่ง event หา server ไม่รอคำตอบ | 23 |
| `await socket.emitWithAck('event', data)` | ถามแล้วรอ ack | 28 |
| `socket.timeout(ms).emitWithAck(...)` | รอ ack ได้ไม่เกิน ms | 29 |
| `socket.on('exception', fn)` | รับ error ที่ handler โยนมา | 33 |
| `io(url, { auth: { … } })` | ส่งข้อมูลไปกับ handshake | 41 |
| `socket.on('connect_error', fn)` | รู้ว่าต่อไม่ผ่านเพราะอะไร | 43 |
| `socket.on('connect', rejoin)` | เข้าห้องเดิมอีกครั้งหลัง reconnect | 51 |

## ฝั่ง server (NestJS gateway)

| คำสั่ง | ทำอะไร | บท |
|---|---|---|
| `new WebSocketServer({ port })` / `wss.on('connection', fn)` | server WebSocket แบบดิบด้วย `ws` | 5 |
| `wss.clients` + `readyState` | วนส่งหาทุกสายที่ยังเปิด (ทำเอง) | 7 |
| `@WebSocketGateway({ namespace, cors })` | class นี้เป็น gateway ของ namespace | 10, 39 |
| `@SubscribeMessage('event')` | method รับ event ตามชื่อ | 11 |
| `handleConnection(client)` / `handleDisconnect(client)` | รู้ว่าใครเข้าและใครออก | 15, 16 |
| `client.disconnect()` | ตัดสายของแท็บนั้นจาก server | 18 |
| `@MessageBody()` | ดึงข้อมูลที่ client ส่งมา | 24 |
| `z.object({ a: z.number() })` | กฎของข้อมูลเขียนเป็น schema ด้วย zod | 30 |
| `@UsePipes(new StandardSchemaValidationPipe())` | ด่านตรวจข้อมูลของ gateway (อ่าน schema จาก `@MessageBody({ schema })`) | 31 |
| `throw new WsException('ข้อความ')` | บอก client ว่าผิดกฎอะไร | 32 |
| `@WebSocketServer() server` | เข้าถึงทุกสายใน namespace | 34 |
| `client.join(room)` / `client.leave(room)` | เข้าและออกห้อง | 36 |
| `server.to(socketId).emit(event, data)` | ส่งหา socket ตัวเดียวด้วย id | 38 |
| `server.use((socket, next) => …)` | ด่านตรวจตอนต่อ | 42 |
| `socket.data` | เก็บข้อมูลของสายนั้นไว้ใช้ภายหลัง | 43 |
| `prisma.message.create` / `findMany` | บันทึกและอ่านข้อความจากฐานข้อมูล | 46, 47 |
| `server.in(room).fetchSockets()` | ดูว่าใครอยู่ในห้อง | 49 |
| `client.on('disconnecting', fn)` | รู้ห้องของสายก่อนที่สายจะหลุด | 50 |

## ข้อควรจำ

- event ต้องสะกดตรงกันทุกตัวอักษรทั้งสองฝั่ง
- `emit` ไม่รอคำตอบ ส่วน `emitWithAck` รอ ack
- หลัง reconnect สายใหม่ไม่อยู่ในห้องใด ต้องเข้าห้องเอง (บท 51)
- ใช้ `disconnecting` เมื่ออยากรู้ห้อง ใช้ `disconnect` เมื่อห้องไม่สำคัญแล้ว
