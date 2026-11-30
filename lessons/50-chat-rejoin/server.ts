// ให้มาแล้ว: room:join กับ room:list (บท 43), chat:send (บท 44) และชื่อจาก handshake.auth.name (บท 42)
// server ไม่ต้องทำอะไรเพิ่มเมื่อ client ต่อใหม่: มันแค่รอ room:join อีกครั้ง
// room:list บอกห้องของสายนี้ (ยกเว้นห้อง id ของตัวเอง) ไว้ดูว่ากลับเข้าห้องแล้วจริง
// chat:send ส่ง chat:message ให้ทุกคนในห้อง

import { Module } from '@nestjs/common';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer, type OnGatewayConnection } from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';

@WebSocketGateway({ namespace: 'lesson50', cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } })
class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Namespace;

  handleConnection(client: Socket): void {
    client.data.name = client.handshake.auth.name;
  }

  @SubscribeMessage('room:join')
  onJoin(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('room:list')
  onList(@ConnectedSocket() client: Socket) {
    return [...client.rooms].filter((room) => room !== client.id);
  }

  @SubscribeMessage('chat:send')
  onSend(@MessageBody() body: { room: string; text: string }, @ConnectedSocket() client: Socket) {
    this.server.to(body.room).emit('chat:message', { from: client.data.name, text: body.text });
  }
}

@Module({ providers: [ChatGateway] })
export default class Lesson50Module {}
