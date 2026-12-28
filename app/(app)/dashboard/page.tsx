// app/(app)/dashboard/page.tsx — Work. Three faces:
//   off      one big orange button: Start
//   waiting  no trip yet; the screen stays awake, so the phone can ring
//   stops    everything to do, in order: now, then, then
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { errorText, getProfile, setAvailability, useAsync } from "@/lib/driver";
import { getLiveJobs, type Job } from "@/lib/jobs";
import { getPickups, type Pickup } from "@/lib/pickups";
import { getMyStoreItems } from "@/lib/door";
import { readySound, useLiveRefresh } from "@/lib/live";
import { firstName, longDateTime, money } from "@/lib/format";
import { placeLines } from "@/lib/place";
import { T } from "@/lib/lang";
import { Big, Huge, Problem, Say, Screen, Tabs, Wait, Wrong } from "@/components/kit";
import LogoIcon from "@/components/LogoIcon";

interface Stop {
  id: string;
  href: string;
  what: string;
  name: string;
  where: string;
  go: string;
}

function tripStop(j: Job): Stop {
  const name = firstName(j.customer.name);
  const at = { id: j.id, href: `/jobs/${j.id}` };
  if (j.status === "ASSIGNED") {
    const left = j.progress.shopCount - j.progress.collectedCount;
    return { ...at, what: left > 1 ? T("Collect from {n} shops", { n: left }) : T("Collect from the shop"), name: (j.shopNames ?? []).join(", ") || j.jobNumber, where: T("Then to {name}", { name }), go: T("Go to the shop") };
  }
  if (j.status === "ON_THE_WAY") return { ...at, what: T("Bring it to"), name, where: placeLines(j.customer, j.destinationCity).big, go: T("Go to {name}", { name }) };
  if (j.status === "FAILED" && !j.mustReturn) return { ...at, what: T("Try again"), name, where: j.retryAt ? longDateTime(j.retryAt) : placeLines(j.customer, j.destinationCity).big, go: T("Go to {name}", { name }) };
  return { ...at, what: T("Take the bag back to"), name: (j.shopNames ?? []).join(", ") || j.jobNumber, where: name, go: T("Go to the shop") };
}
const returnStop = (p: Pickup): Stop => p.status === "PICKED_UP"
  ? { id: p.id, href: `/pickups/${p.id}`, what: T("Give it to"), name: p.shop.name, where: p.shop.location ?? "", go: T("Go to the shop") }
  : { id: p.id, href: `/pickups/${p.id}`, what: T("Collect a return from"), name: firstName(p.customer.name), where: placeLines(p.customer, p.customer.city).big, go: T("Go to {name}", { name: firstName(p.customer.name) }) };

async function load() {
  const [profile, jobs, pickups, store] = await Promise.all([getProfile(), getLiveJobs(), getPickups(), getMyStoreItems()]);
  // A trip finished at the door has nothing left but its items for the store.
  const trips = jobs.filter((j) => !(j.status === "CANCELLED" && j.door));
  const live = pickups.filter((p) => p.status !== "DELIVERED" && p.status !== "CANCELLED");
  const later = (j: Job) => j.status === "FAILED" && !j.mustReturn;
  const stops = [...trips.filter((j) => !later(j)).map(tripStop), ...live.sort((a, b) => Number(b.status === "PICKED_UP") - Number(a.status === "PICKED_UP")).map(returnStop), ...trips.filter(later).map(tripStop)];
  if (store.items.length) stops.push({ id: "store", href: "/store", what: store.items.length === 1 ? T("Bring back 1 item") : T("Bring back {n} items", { n: store.items.length }), name: T("Bakhaar store"), where: store.payWaiting > 0 ? T("You get {money}", { money: money(store.payWaiting) }) : "", go: T("Bakhaar store") });
  return { profile, stops };
}

/** The phone doesn't sleep on this screen: a sleeping phone can't ring. */
function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let live = true;
    const go = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((l) => { if (live) lock = l; else void l.release(); }).catch(() => undefined);
    };
    go();
    document.addEventListener("visibilitychange", go);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", go);
      void lock?.release().catch(() => undefined);
    };
  }, [on]);
}

export default function WorkPage() {
  const { data, error, reload, refresh, setData } = useAsync(load, []);
  useLiveRefresh(refresh);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const off = data?.profile.status === "OFFLINE";
  useAwake(!!data && !off && data.stops.length === 0);

  async function duty(on: boolean) {
    if (!data) return;
    if (on) readySound();
    setBusy(true);
    setErr(null);
    try {
      const r = await setAvailability(on ? "ACTIVE" : "OFFLINE");
      setData({ ...data, profile: { ...data.profile, status: r.status } });
    } catch (e) {
      setErr(T(errorText(e)));
    } finally {
      setBusy(false);
    }
  }

  if (error && !data) return <Problem text={error} again={reload} foot={<Tabs />} />;
  if (!data) return <Wait />;

  if (!data.stops.length && off) return (
    <Screen tone="night" foot={<div className="-mx-5 -mb-[max(18px,env(safe-area-inset-bottom))] rounded-t-[32px] bg-white px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3"><Tabs /></div>}>
      <span className="mt-4"><LogoIcon size={54} /></span>
      <Huge max={58} className="mt-7 short:mt-3">{T("Hello, {name}. Ready to work?", { name: firstName(data.profile.name) })}</Huge>
      <div className="flex min-h-[250px] flex-1 flex-col items-center justify-center gap-4 py-5">
        <Wrong>{err}</Wrong>
        <button type="button" onClick={() => duty(true)} disabled={busy} className="flex aspect-square w-[min(68vw,280px)] items-center justify-center rounded-full bg-accent p-4 text-[min(15vw,56px)] font-extrabold leading-none tracking-[-0.055em] text-ink disabled:opacity-70">{T("Start")}</button>
      </div>
    </Screen>
  );

  if (!data.stops.length) return (
    <Screen tone="night" top={<header className="flex min-h-[52px] items-center justify-between gap-3"><b className="text-[19px] font-extrabold leading-tight">{T("You are working")}</b><button type="button" onClick={() => duty(false)} disabled={busy} className="min-h-[52px] rounded-full bg-[#1C513C] px-6 text-[18px] font-extrabold">{T("Stop")}</button></header>} foot={<div className="-mx-5 -mb-[max(18px,env(safe-area-inset-bottom))] rounded-t-[32px] bg-white px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3"><Tabs /></div>}>
      <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
        <Wrong>{err}</Wrong>
        <span aria-hidden="true" className="flex aspect-square w-[min(58vw,240px)] items-center justify-center rounded-full bg-[#1C513C]"><span className="animate-breathe flex h-[64%] w-[64%] items-center justify-center rounded-full bg-[#2B6A50]"><span className="h-[44%] w-[44%] rounded-full bg-accent" /></span></span>
        <Huge max={54} className="mt-9 short:mt-3">{T("No trip yet")}</Huge>
        <Say>{T("Keep the app open. It rings.")}</Say>
      </div>
    </Screen>
  );

  const [now, ...then] = data.stops;
  return (
    <Screen foot={<><Wrong>{err}</Wrong><Big href={now.href} className="mb-2.5">{now.go}</Big><Tabs /></>}>
      <div className="mt-2 flex items-center justify-between gap-3">
        <Huge max={54}>{data.stops.length === 1 ? T("1 stop") : T("{n} stops", { n: data.stops.length })}</Huge>
        {off && <button type="button" onClick={() => duty(true)} disabled={busy} className="min-h-[56px] shrink-0 rounded-full bg-accent px-6 text-[19px] font-extrabold">{T("Start")}</button>}
      </div>
      {off && <Say className="!mt-2 !text-[18px]">{T("You are off. Finish these. New trips come after you press Start.")}</Say>}
      <ol className="mt-6 short:mt-3">
        {[now, ...then].map((s, i) => (
          <li key={s.id} className={`relative pl-11 ${i < then.length ? "pb-4" : ""}`}>
            {i < then.length && <span className="absolute -bottom-6 left-3 top-8 w-1.5 bg-[#C9D3CD]" />}
            <span className={`absolute left-0 top-6 h-[30px] w-[30px] rounded-full border-[6px] ${i === 0 ? "border-brand bg-accent" : "border-[#C9D3CD] bg-white"}`} />
            <Link href={s.href} className={`block rounded-[28px] px-5 py-[18px] ${i === 0 ? "bg-brand-light" : "bg-surface-sunken"}`}>
              <span className="block text-[17px] font-bold leading-snug">{s.what}</span>
              <b className={`mt-0.5 block break-words font-extrabold leading-[1.08] tracking-[-0.045em] ${i === 0 ? "text-[32px] max-[359px]:text-[27px]" : "text-[24px]"}`}>{s.name}</b>
              {s.where && <span className="mt-1 block break-words text-[17px] leading-snug">{s.where}</span>}
            </Link>
          </li>
        ))}
      </ol>
    </Screen>
  );
}
