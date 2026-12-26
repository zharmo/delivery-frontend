// lib/live.ts
//
// NEW TRIPS, WITHOUT PRESSING ANYTHING. While the app is open it asks the
// office every 20 seconds what is new. Something new → the phone rings and
// shakes (Profile → Notifications), a message drops down, and the screen that
// is open loads again. A closed app can't ring: that needs push messages.
"use client";

import { useEffect, useState } from "react";
import { getNotifications, PREF_KINDS, readPrefs, type DriverNotification } from "@/lib/driver";
import { toDate } from "@/lib/format";

const EVERY = 20_000;
const RUNG_KEY = "bakhaar_delivery_rung_until";
export const LIVE_EVENT = "bakhaar-live";

let list: DriverNotification[] = [];
const listeners = new Set<() => void>();

const at = (n: DriverNotification) => toDate(n.at)?.getTime() ?? 0;
export const wanted = (n: DriverNotification) => {
  const key = PREF_KINDS[n.kind];
  return !key || readPrefs()[key];
};

/* ── sound ─────────────────────────────────────────────────────────── */

let audio: AudioContext | null = null;

/** A browser only plays sound after a first touch: this prepares it. */
export function readySound() {
  try {
    audio ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audio.state === "suspended") void audio.resume();
  } catch {
    /* no sound on this phone */
  }
}

/** Three rising notes, twice, and a long shake. */
export function ring() {
  const prefs = readPrefs();
  if (prefs.vibrate) navigator.vibrate?.([300, 120, 300, 120, 500]);
  if (!prefs.sound) return;
  readySound();
  const ctx = audio;
  if (!ctx) return;
  [0, 0.18, 0.36, 0.95, 1.13, 1.31].forEach((delay, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + delay;
    o.frequency.value = [660, 880, 1175][i % 3];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.18);
  });
}

/* ── asking ────────────────────────────────────────────────────────── */

const rungUntil = () => {
  try {
    return Number(window.localStorage.getItem(RUNG_KEY) || 0);
  } catch {
    return 0;
  }
};

async function ask(onNews: (n: DriverNotification) => void) {
  try {
    list = await getNotifications();
  } catch {
    return; // no internet: ask again in 20 seconds
  }
  const newest = Math.max(0, ...list.map(at));
  const before = rungUntil();
  try {
    if (newest > before || !before) window.localStorage.setItem(RUNG_KEY, String(newest || 1));
  } catch {
    /* private mode */
  }
  // The very first time on this phone nothing rings: it is all old news.
  const news = before ? list.filter((n) => at(n) > before) : [];
  listeners.forEach((f) => f());
  if (news.length) {
    window.dispatchEvent(new Event(LIVE_EVENT));
    const loud = news.filter(wanted).sort((a, b) => at(b) - at(a))[0];
    if (loud) onNews(loud);
  }
}

/** Runs once, in the frame of the app (AppShell). */
export function useOfficeNews(on: boolean, onNews: (n: DriverNotification) => void) {
  useEffect(() => {
    if (!on) return;
    const go = () => void ask(onNews);
    go();
    const t = setInterval(go, EVERY);
    const back = () => {
      if (document.visibilityState === "visible") go();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    window.addEventListener("pointerdown", readySound, { once: true });
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
      window.removeEventListener("pointerdown", readySound);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
}

/** Loads the open screen again: after office news, every 30 seconds, and when the driver comes back to the app. */
export function useLiveRefresh(refresh: () => void) {
  useEffect(() => {
    const go = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const t = setInterval(go, 30_000);
    window.addEventListener(LIVE_EVENT, go);
    document.addEventListener("visibilitychange", go);
    return () => {
      clearInterval(t);
      window.removeEventListener(LIVE_EVENT, go);
      document.removeEventListener("visibilitychange", go);
    };
  }, [refresh]);
}

/** How many came since the driver last looked at the list. */
export function useUnread() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const seen = () => {
      try {
        return Number(window.localStorage.getItem("bakhaar_delivery_notif_seen") || 0);
      } catch {
        return 0;
      }
    };
    const go = () => setCount(list.filter((n) => wanted(n) && at(n) > seen()).length);
    go();
    listeners.add(go);
    window.addEventListener("bakhaar-notif-seen", go);
    return () => {
      listeners.delete(go);
      window.removeEventListener("bakhaar-notif-seen", go);
    };
  }, []);
  return count;
}
