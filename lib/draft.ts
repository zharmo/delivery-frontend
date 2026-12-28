// lib/draft.ts — what the driver already did on a screen stays when the phone
// loads the page again (opening the camera can do that).
"use client";

import { useEffect, useState } from "react";

export function useDraft<T>(key: string, start: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      return typeof window === "undefined" ? start : (JSON.parse(window.sessionStorage.getItem(key) ?? "null") as T | null) ?? start;
    } catch {
      return start;
    }
  });
  useEffect(() => {
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export const dropDraft = (key: string) => {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

/** Trips the driver already opened: a new one starts with the orange screen. */
const SEEN = "bakhaar_trips_seen";
export const tripSeen = (id: string) => {
  try {
    return (JSON.parse(window.localStorage.getItem(SEEN) ?? "[]") as string[]).includes(id);
  } catch {
    return true;
  }
};
export const seeTrip = (id: string) => {
  try {
    const old = JSON.parse(window.localStorage.getItem(SEEN) ?? "[]") as string[];
    window.localStorage.setItem(SEEN, JSON.stringify([id, ...old.filter((x) => x !== id)].slice(0, 60)));
  } catch {
    /* ignore */
  }
};
