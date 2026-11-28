"use client";

import { useEffect, useSyncExternalStore } from "react";

// บท 11-13 ยังไม่มีการล็อกอิน แต่ละแท็บจึงได้ชื่อเล่น (เช่น Tab-4F2K) ไว้แยกแท็บใน log
// ชื่อจำไว้แยกตามแท็บ (sessionStorage)
const KEY = "socket-lesson-nickname";
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function saveNickname(name: string) {
  try {
    sessionStorage.setItem(KEY, name);
  } catch {
    // storage blocked: the nickname just will not be remembered
  }
  listeners.forEach((l) => l());
}

function makeDefault() {
  saveNickname("Tab-" + Math.random().toString(36).slice(2, 6).toUpperCase());
}

// `const [nickname, setNickname] = useNickname()`  ("" during the first server render)
export function useNickname(): [string, (name: string) => void] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  // First visit in this tab: create the default once the page is on screen.
  useEffect(() => {
    if (readRaw() === null) makeDefault();
  }, []);
  return [raw ?? "", saveNickname];
}
