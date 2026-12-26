// app/(app)/profile/notifications/page.tsx — which news rings, and how. Saved on this phone.
"use client";

import { useEffect, useState } from "react";
import { DEFAULT_PREFS, readPrefs, savePrefs, type NotifPrefs } from "@/lib/driver";
import { ring } from "@/lib/live";
import { BackBar, Button, Label, Page } from "@/components/ui";

const GROUPS: { title: string; rows: [keyof NotifPrefs, string, string][] }[] = [
  { title: "How", rows: [["sound", "Sound", "Rings for news"], ["vibrate", "Shake", "Not on iPhone"]] },
  { title: "For what", rows: [["newTrip", "New trips", "Also when one is taken back"], ["pickups", "Returns", "Something to collect"], ["office", "Changes", "New times and other changes"], ["money", "Money", "You are paid, or the office took your cash"]] },
];

export default function SoundPage() {
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  useEffect(() => setPrefs(readPrefs()), []);
  const flip = (k: keyof NotifPrefs) => {
    const next = { ...prefs, [k]: !prefs[k] };
    setPrefs(next);
    savePrefs(next);
  };
  return (
    <>
      <BackBar title="Sound and news" href="/profile" />
      <Page bottom="none">
        <p className="rounded-[24px] bg-accent-light p-5 text-[18px] font-bold leading-snug">The app rings only while it is open. Keep it open when you work.</p>
        {GROUPS.map((g) => (
          <section key={g.title} className="mt-2">
            <Label className="mb-1">{g.title}</Label>
            <ul className="divide-y-2 divide-line-soft">{g.rows.map(([k, title, sub]) => (
              <li key={k}><button type="button" role="switch" aria-checked={prefs[k]} onClick={() => flip(k)} className="flex min-h-[76px] w-full items-center justify-between gap-4 py-3 text-left"><span className="min-w-0"><b className="block text-[19px] font-extrabold leading-tight">{title}</b><span className="block text-[16px] leading-snug text-ink-muted">{sub}</span></span><span aria-hidden="true" className={`relative h-10 w-[68px] shrink-0 rounded-full ${prefs[k] ? "bg-brand" : "bg-[#A9B3AE]"}`}><span className={`absolute top-1 h-8 w-8 rounded-full bg-white ${prefs[k] ? "left-[32px]" : "left-1"}`} /></span></button></li>
            ))}</ul>
          </section>
        ))}
        <Button onClick={ring} variant="secondary" className="w-full">Try it</Button>
      </Page>
    </>
  );
}
