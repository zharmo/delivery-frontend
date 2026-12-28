// lib/driver.ts
//
// The driver: signing in and out, their profile, their duty status
// (online / busy / offline), their password and their notifications.
"use client";

import { useCallback, useEffect, useState } from "react";
import { T } from "./lang";
import { apiFetch, setToken, clearToken, clearPaused, serverLogout, ApiError } from "./api";

/* ── types ──────────────────────────────────────────────────────────── */

export type DutyStatus = "ACTIVE" | "BUSY" | "OFFLINE";

export interface DriverProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
  /** ACTIVE (online), BUSY, OFFLINE — or SUSPENDED (paused by the office). */
  status: string;
  vehicleType: string | null;
  vehicleNumber: string | null;
  assignedLocation: string | null;
  joinedAt: string;
  editableFields: string[];
}

export interface Session {
  token: string;
  user: { id: string; name: string; email: string };
  driver: { id: string; status: string };
}

export interface DriverNotification {
  id: string;
  /** trip · taken · office · pickup · paid · cash */
  kind: string;
  title: string;
  body: string | null;
  at: string;
  link: string | null;
}

export const VEHICLES: { value: string; label: string }[] = [
  { value: "motorbike", label: "Motorbike" },
  { value: "car", label: "Car" },
  { value: "bicycle", label: "Bicycle" },
  { value: "on foot", label: "On foot" },
];

/* ── auth ───────────────────────────────────────────────────────────── */

const USER_KEY = "bakhaar_delivery_user";

export async function login(email: string, password: string): Promise<Session> {
  const data = await apiFetch<Session>("/delivery/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setToken(data.token);
  clearPaused();
  try {
    window.localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  } catch {
    /* ignore */
  }
  return data;
}

export async function logout() {
  // The server first (at most 4 seconds), so the sign-in is really over.
  await Promise.race([serverLogout(), new Promise((r) => setTimeout(r, 4000))]);
  clearToken();
  try {
    window.localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
  window.location.href = "/login";
}

export function storedUser(): { id: string; name: string; email: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/* ── profile ────────────────────────────────────────────────────────── */

export const getProfile = () => apiFetch<DriverProfile>("/delivery/profile");

export const updateProfile = (body: { phone?: string; vehicleType?: string; vehicleNumber?: string }) =>
  apiFetch<DriverProfile>("/delivery/profile", { method: "PATCH", body: JSON.stringify(body) });

export const setAvailability = (status: DutyStatus) =>
  apiFetch<{ status: string }>("/delivery/availability", { method: "PATCH", body: JSON.stringify({ status }) });

/**
 * Changing the password signs the driver out on every other phone; this
 * phone gets a fresh login back (`token`), which is saved right away.
 */
export const changePassword = async (currentPassword: string, newPassword: string) => {
  const res = await apiFetch<{ changed: boolean; token?: string | null }>("/delivery/password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (res?.token) setToken(res.token);
  return res;
};

/* ── notifications ──────────────────────────────────────────────────── */

export const getNotifications = () => apiFetch<DriverNotification[]>("/delivery/ops/notifications");

/** The news in the driver's language: the server writes short English lines. */
export function newsText(n: DriverNotification): { title: string; body: string } {
  const number = n.title.match(/[A-Z]{2,4}-\d+/)?.[0] ?? "";
  const amount = n.title.match(/\$[\d.,]+/)?.[0] ?? "";
  switch (n.kind) {
    case "trip":
      return { title: T("New trip"), body: number };
    case "taken":
      return { title: T("The office took a trip back"), body: number };
    case "pickup":
      return { title: T("New return to collect"), body: number };
    case "paid":
      return { title: T("You were paid {money}", { money: amount }), body: n.body ?? "" };
    case "cash":
      return { title: T("The office took {money} from you", { money: amount }), body: n.body ?? "" };
    default:
      return { title: T("Something changed"), body: [number, n.body].filter(Boolean).join(", ") };
  }
}

const SEEN_KEY = "bakhaar_delivery_notif_seen";

/** When the driver last opened the notifications page. */
export function lastSeen(): number {
  try {
    return Number(window.localStorage.getItem(SEEN_KEY) || 0);
  } catch {
    return 0;
  }
}
export function markSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, String(Date.now()));
    window.dispatchEvent(new Event("bakhaar-notif-seen"));
  } catch {
    /* ignore */
  }
}

/** Sound / vibrate / reminders — saved on this phone only. */
export interface NotifPrefs {
  newTrip: boolean;
  pickups: boolean;
  office: boolean;
  money: boolean;
  sound: boolean;
  vibrate: boolean;
}
const PREFS_KEY = "bakhaar_delivery_notif_prefs";
export const DEFAULT_PREFS: NotifPrefs = { newTrip: true, pickups: true, office: true, money: true, sound: true, vibrate: true };

export function readPrefs(): NotifPrefs {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
  } catch {
    return DEFAULT_PREFS;
  }
}
export function savePrefs(p: NotifPrefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

/** Which notification kinds a setting covers. */
export const PREF_KINDS: Record<string, keyof NotifPrefs> = {
  trip: "newTrip",
  taken: "newTrip",
  office: "office",
  pickup: "pickups",
  paid: "money",
  cash: "money",
};

/* ── a tiny data hook ───────────────────────────────────────────────── */

/** loading / error (with retry) / data — the three states every screen needs. */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loader()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => run(), [run]);

  /** Reload without flashing the loading state. */
  const refresh = useCallback(() => {
    loader()
      .then(setData)
      .catch(() => {
        /* keep what is on screen */
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, loading, error, reload: run, refresh, setData };
}

export const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");