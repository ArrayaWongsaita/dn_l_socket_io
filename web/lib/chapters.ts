// รายชื่อบททั้งหมดของคอร์ส (เมนูด้านบนและหน้าแรกอ่านจากที่นี่)
export const stages = [
  { name: "ช่วง 1 ทำไมต้อง real-time", chapters: [
    ["01-http-polling", "HTTP กับ polling"],
    ["02-raw-websocket", "WebSocket ดิบ"],
    ["03-raw-ws-limits", "ข้อจำกัดของ WebSocket ดิบ"],
  ] },
  { name: "ช่วง 2 รู้จัก Socket.IO", chapters: [
    ["04-what-is-socketio", "Socket.IO คืออะไร"],
    ["05-connect-disconnect", "เชื่อมต่อ ตัดการเชื่อมต่อ และ reconnect"],
    ["06-socket-in-react", "Socket ใน React"],
  ] },
  { name: "ช่วง 3 ส่งข้อความ", chapters: [
    ["07-client-to-server", "Client ส่งหา Server"],
    ["08-server-to-client", "Server ส่งหา Client"],
    ["09-acknowledgement", "Acknowledgement"],
    ["10-validation-errors", "ข้อมูลผิดและ error"],
  ] },
  { name: "ช่วง 4 ส่งหาหลายคน", chapters: [
    ["11-broadcast", "ทุกคน / ทุกคนยกเว้นฉัน"],
    ["12-rooms", "Rooms"],
    ["13-namespaces", "Namespaces"],
  ] },
  { name: "ช่วง 5 แชทจริง", chapters: [
    ["14-handshake-auth", "ระบุตัวตนตอน handshake"],
    ["15-chat-rooms", "ห้องแชท"],
    ["16-chat-history", "ประวัติข้อความ"],
    ["17-members-reconnect", "สมาชิกในห้องและการกลับมา"],
  ] },
] as const;

export const chapters = stages.flatMap((stage) => stage.chapters.map(([folder, title]) => ({ folder, title, nn: folder.slice(0, 2) })));
