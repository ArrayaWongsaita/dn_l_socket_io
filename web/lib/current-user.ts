"use client";

import { useSyncExternalStore } from "react";

// "ล็อกอิน" ในคอร์สนี้ = เลือกผู้ใช้จากรายชื่อ (บท 14)
// จำไว้ใน sessionStorage ทุกหน้าในแท็บนี้จึงรู้ว่าคุณเป็นใคร
// (sessionStorage แยกตามแท็บ แต่ละแท็บจึงเป็นคนละผู้ใช้ได้พร้อมกัน)

export type CurrentUser = { id: number; name: string };

const KEY = "socket-lesson-user";
const listeners = new Set<() => void>();

// Reads the saved user as raw text (a string is easy for React to compare).
function readRaw(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null; // sessionStorage can be blocked; behave as "nobody picked yet"
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function saveCurrentUser(user: CurrentUser | null) {
  try {
    if (user) sessionStorage.setItem(KEY, JSON.stringify(user));
    else sessionStorage.removeItem(KEY);
  } catch {
    // ignore: nothing we can do if storage is blocked
  }
  listeners.forEach((l) => l());
}

// React hook: `const user = useCurrentUser()` -> { id, name } or null.
export function useCurrentUser(): CurrentUser | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CurrentUser;
  } catch {
    return null; // a corrupted saved value counts as "nobody picked yet"
  }
}
