// บท 50: รู้ห้องก่อนสายหลุด (ฝั่ง server)
// ฝึก: disconnecting, socket.rooms
// ให้มาแล้ว: room:join (บท 44) และชื่อจาก handshake.auth.name (บท 43)
// ตอน 'disconnecting' ห้องของ socket ยังอยู่ครบ; ตอน disconnect ห้องว่างแล้ว
// ทุก socket อยู่ในห้องชื่อ id ของตัวเองเสมอ
// ตัวอย่าง: handleDisconnect พิมพ์ชื่อกับจำนวนห้องที่เหลือ (0)

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, type OnGatewayConnection, type OnGatewayDisconnect } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson50', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  handleConnection(client: Socket): void {
    client.data.name = client.handshake.auth.name;
    client.on('disconnecting', () => {
      // ข้อ 1: บอกทุกห้องที่สายนี้อยู่ (ยกเว้นห้อง id ของตัวเอง) ว่า client.data.name ออกแล้ว ด้วย event chat:left
      // แนวทาง: ใน disconnecting ห้องยังอยู่ (ต่างจาก disconnect); วนทุกห้องของสายนี้ แล้วบอกคนที่เหลือ
      for (const room of client.rooms) {
        if (room !== client.id) client.to(room).emit('chat:left', client.data.name);
      }
    });
  }

  // ตัวอย่าง: ตอน disconnect ห้องถูกเก็บกวาดแล้ว จึงเหลือ 0
  handleDisconnect(client: Socket): void {
    console.log('ออกแล้ว:', client.data.name, 'rooms ตอน disconnect:', client.rooms.size);
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    return { ok: true, room };
  }
}

@Module({ providers: [ChatGateway] })
export default class Lesson50Module {}
