// app/(app)/profile/page.tsx — Me: working or not, the language, my things, sign out.
"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { errorText, getProfile, logout, setAvailability, useAsync, VEHICLES } from "@/lib/driver";
import { getEarnings } from "@/lib/pickups";
import { useUnread } from "@/lib/live";
import { firstName, initials, money } from "@/lib/format";
import { T } from "@/lib/lang";
import { Back, Big, Help, Huge, Problem, Say, Screen, Tabs, Wait, Wrong } from "@/components/kit";
import LanguageButton from "@/components/LanguageButton";

export default function MePage() {
  const { data, error, reload, setData } = useAsync(async () => {
    const [profile, earnings] = await Promise.all([getProfile(), getEarnings().catch(() => null)]);
    return { profile, hold: earnings?.cash.toHandOver ?? 0 };
  }, []);
  const unread = useUnread();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<"me" | "help" | "out">("me");

  if (error && !data) return <Problem text={error} again={reload} foot={<Tabs />} />;
  if (!data) return <Wait />;
  if (view === "help") return <Help onClose={() => setView("me")} />;
  if (view === "out") return (
    <Screen tone={data.hold > 0 ? "orange" : "white"} middle top={<Back onClick={() => setView("me")}>{T("Me")}</Back>} foot={<Big look={data.hold > 0 ? "ink" : "dark"} busy={busy} onClick={() => { setBusy(true); void logout(); }}>{T("Yes, sign out")}</Big>}>
      <Huge max={62}>{T("Sign out?")}</Huge>
      <Say className="font-bold">{data.hold > 0 ? T("You still hold {money} of the customers. Give it to the office first.", { money: money(data.hold) }) : T("The app doesn't ring when you are signed out.")}</Say>
    </Screen>
  );

  const p = data.profile;
  const off = p.status === "OFFLINE";
  async function duty() {
    if (!data) return;
    setBusy(true);
    setErr(null);
    try {
      const r = await setAvailability(off ? "ACTIVE" : "OFFLINE");
      setData({ ...data, profile: { ...data.profile, status: r.status } });
    } catch (e) {
      setErr(T(errorText(e)));
    } finally {
      setBusy(false);
    }
  }
  const vehicle = VEHICLES.find((v) => v.value === p.vehicleType)?.label;
  const row = "flex min-h-[70px] w-full items-center justify-between gap-3 py-2 text-left text-[21px] font-extrabold leading-tight tracking-[-0.035em]";
  const end = <ChevronRight size={26} strokeWidth={2.8} className="shrink-0" />;
  return (
    <Screen foot={<Tabs />}>
      <div className="mt-2 flex items-center gap-4">
        <span aria-hidden="true" className="flex h-[80px] w-[80px] shrink-0 items-center justify-center rounded-full bg-accent text-[31px] font-extrabold tracking-[-0.04em]">{initials(p.name)}</span>
        <div className="min-w-0"><h1 className="break-words text-[40px] font-extrabold leading-none tracking-[-0.05em] max-[359px]:text-[32px]">{firstName(p.name)}</h1><p className="mt-1.5 break-words text-[18px] leading-snug">{[vehicle && T(vehicle), p.assignedLocation].filter(Boolean).join(", ") || p.phone}</p></div>
      </div>
      <div className={`mt-6 flex min-h-[84px] items-center justify-between gap-3 rounded-[28px] py-3 pl-5 pr-4 ${off ? "bg-surface-sunken" : "bg-brand-light"}`}>
        <b className="min-w-0 text-[22px] font-extrabold leading-tight tracking-[-0.035em] max-[359px]:text-[18px]">{off ? T("You are off") : T("You are working")}</b>
        <button type="button" onClick={duty} disabled={busy} className={`min-h-[54px] shrink-0 rounded-full px-6 max-[359px]:px-4 text-[18px] font-extrabold ${off ? "bg-accent" : "bg-brand text-white"}`}>{off ? T("Start") : T("Stop")}</button>
      </div>
      <div className="mt-3"><Wrong>{err}</Wrong><LanguageButton /></div>
      <div className="mt-3 divide-y-2 divide-line-soft border-b-2 border-line-soft">
        <Link href="/notifications" className={row}><span>{T("News")}</span><span className="flex items-center gap-2">{unread > 0 && <span className="flex h-9 min-w-9 items-center justify-center rounded-full bg-accent px-2.5 text-[18px]">{unread > 9 ? "9+" : unread}</span>}{end}</span></Link>
        <Link href="/history" className={row}>{T("Finished trips")}{end}</Link>
        <Link href="/profile/details" className={row}>{T("My phone and vehicle")}{end}</Link>
        <Link href="/profile/notifications" className={row}>{T("Sound")}{end}</Link>
        <Link href="/profile/password" className={row}>{T("Password")}{end}</Link>
        <button type="button" onClick={() => setView("help")} className={row}>{T("Call the office")}{end}</button>
        <button type="button" onClick={() => setView("out")} className={`${row} text-danger`}>{T("Sign out")}{end}</button>
      </div>
    </Screen>
  );
}
