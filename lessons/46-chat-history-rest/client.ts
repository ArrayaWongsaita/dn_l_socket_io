// ให้มาแล้ว: fetch (บท 01) และ zustand store (บท 20) — บทนี้ขอประวัติทาง REST ไม่ใช้ socket

import { create } from 'zustand';

export type Message = { id: number; text: string };

type LessonState = {
  history: (url: string, room: string, limit: number) => Promise<Message[]>;
  count: (url: string, room: string) => Promise<number>;
};

export const useLesson = create<LessonState>()(() => ({
  history: async (url, room, limit) => {
    const response = await fetch(`${url}/lesson46/rooms/${room}/messages?limit=${limit}`);
    return response.json() as Promise<Message[]>;
  },

  count: async (url, room) => {
    const response = await fetch(`${url}/lesson46/rooms/${room}/count`);
    return response.json() as Promise<number>;
  },
}));
