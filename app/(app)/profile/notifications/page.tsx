// app/(app)/profile/notifications/page.tsx — the sound of the app. Saved on this phone.
"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PREFS, readPrefs, savePrefs, type NotifPrefs } from "@/lib/driver";
import { ring } from "@/lib/live";
import { T } from "@/lib/lang";
import { Back, Big, Huge, Say, Screen } from "@/components/kit";

const ROWS: [keyof NotifPrefs, string][] = [["sound", "Sound"], ["vibrate", "Shake"], ["newTrip", "New trips"], ["pickups", "Returns"], ["office", "Changes"], ["money", "Money"]];

export default function SoundPage() {
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  useEffect(() => setPrefs(readPrefs()), []);
  const flip = (k: keyof NotifPrefs) => {
    const next = { ...prefs, [k]: !prefs[k] };
    setPrefs(next);
    savePrefs(next);
  };
  return (
    <Screen top={<Back href="/profile">{T("Me")}</Back>} foot={<Big onClick={ring}>{T("Try it")}</Big>}>
      <Huge max={52} className="mt-5">{T("Sound")}</Huge>
      <Say>{T("The app rings only when it is open. Keep it open when you work.")}</Say>
      <ul className="mt-4 divide-y-2 divide-line-soft">{ROWS.map(([k, title]) => (
        <li key={k}><button type="button" role="switch" aria-checked={prefs[k]} onClick={() => flip(k)} className="flex min-h-[72px] w-full items-center justify-between gap-4 text-left text-[21px] font-extrabold tracking-[-0.03em]">{T(title)}<span aria-hidden="true" className={`relative h-10 w-[68px] shrink-0 rounded-full ${prefs[k] ? "bg-brand" : "bg-[#A9B3AE]"}`}><span className={`absolute top-1 h-8 w-8 rounded-full bg-white ${prefs[k] ? "left-[32px]" : "left-1"}`} /></span></button></li>
      ))}</ul>
    </Screen>
  );
}
