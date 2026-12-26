// app/(app)/dashboard/page.tsx — Home: am I working, what do I do now, how much cash do I hold.
"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { errorText, getProfile, setAvailability, useAsync, type DutyStatus } from "@/lib/driver";
import { getLiveJobs } from "@/lib/jobs";
import { getEarnings, getPickups } from "@/lib/pickups";
import { getMyStoreItems } from "@/lib/door";
import { useLiveRefresh } from "@/lib/live";
import { firstName, money } from "@/lib/format";
import { Button, ErrorState, Label, Page, Skeleton, TopBar, useToast } from "@/components/ui";
import TripCard from "@/components/TripCard";

async function loadHome() {
  const [profile, jobs, earnings, pickups, store] = await Promise.all([getProfile(), getLiveJobs(), getEarnings(), getPickups(), getMyStoreItems().catch(() => null)]);
  return { profile, jobs, earnings, store, pickups: pickups.filter((p) => p.status !== "DELIVERED" && p.status !== "CANCELLED") };
}

export default function HomePage() {
  const { data, error, reload, refresh, setData } = useAsync(loadHome, []);
  useLiveRefresh(refresh);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function duty(status: DutyStatus) {
    if (!data) return;
    setBusy(true);
    try {
      const r = await setAvailability(status);
      setData({ ...data, profile: { ...data.profile, status: r.status } });
    } catch (e) {
      toast.show(errorText(e), "danger");
    } finally {
      setBusy(false);
    }
  }

  const status = data?.profile.status;
  const working = status === "ACTIVE" || status === "BUSY";
  const cash = data?.earnings.cash.toHandOver ?? 0;
  const store = data?.store?.items.length ?? 0;

  return (
    <>
      {toast.node}
      <TopBar title={data ? `Hello, ${firstName(data.profile.name)}` : "Hello"} />
      <Page>
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={3} height={170} /> : (
          <>
            <button type="button" role="switch" aria-checked={working} disabled={busy} onClick={() => duty(working ? "OFFLINE" : "ACTIVE")} className={`flex min-h-[84px] w-full items-center justify-between gap-4 rounded-[24px] p-[18px] text-left disabled:opacity-70 ${status === "BUSY" ? "bg-accent-light" : working ? "bg-brand-light" : "bg-surface-sunken"}`}>
              <span className="min-w-0"><b className="block text-[24px] font-extrabold leading-tight tracking-[-0.035em]">{status === "BUSY" ? "You are busy" : working ? "You are working" : "You are off"}</b><span className="mt-0.5 block text-[16px] leading-snug text-ink-soft">{status === "BUSY" ? "No new trips now. Change it in Me." : working ? "The office can give you trips." : "Press to start working."}</span></span>
              <span aria-hidden="true" className={`relative h-10 w-[68px] shrink-0 rounded-full ${working ? "bg-brand" : "bg-[#A9B3AE]"}`}><span className={`absolute top-1 h-8 w-8 rounded-full bg-white transition-all motion-reduce:transition-none ${working ? "left-[32px]" : "left-1"}`} /></span>
            </button>

            {data.jobs.length > 0 ? (
              <section className="mt-3">
                <Label className="mb-3">Your trip now</Label>
                <TripCard job={data.jobs[0]} big />
                {data.jobs.length > 1 && <Button href="/jobs" variant="secondary" className="mt-3 w-full" iconRight={ArrowRight}>{data.jobs.length - 1} more trip{data.jobs.length === 2 ? "" : "s"}</Button>}
              </section>
            ) : (
              <div className="rounded-[28px] bg-surface-sunken px-5 py-10 text-center">
                <p className="text-[27px] font-extrabold leading-[1.1] tracking-[-0.04em]">No trip now</p>
                <p className="mx-auto mt-2 max-w-[330px] text-[17px] leading-relaxed text-ink-muted">{working ? "Keep this app open. It rings when the office gives you a trip." : "Start working to get trips."}</p>
              </div>
            )}

            {store > 0 && <Todo href="/store" color="bg-accent-soft" title="Bring items to the Bakhaar store" text={`${store} refused item${store === 1 ? "" : "s"} still with you${(data.store?.payWaiting ?? 0) > 0 ? `. You get ${money(data.store!.payWaiting)} after that.` : ""}`} />}
            {data.pickups.length > 0 && <Todo href="/pickups" color="bg-brand-light" title={`${data.pickups.length} return${data.pickups.length === 1 ? "" : "s"} to collect`} text={data.earnings.pickupPay ? `You earn ${money(data.earnings.pickupPay)} for each.` : "From a customer to a shop."} />}

            <div className="mt-2 grid grid-cols-2 gap-3 max-[339px]:grid-cols-1">
              <Money href="/earnings" label="Cash to hand in" value={cash} color={cash > 0 ? "bg-accent-light" : "bg-surface-sunken"} />
              <Money href="/earnings" label="You earned today" value={data.earnings.pay.today} color="bg-surface-sunken" />
            </div>
          </>
        )}
      </Page>
    </>
  );
}

const Todo = ({ href, color, title, text }: { href: string; color: string; title: string; text: string }) => (
  <Link href={href} className={`flex items-center justify-between gap-4 rounded-[24px] p-[18px] ${color}`}>
    <span className="min-w-0"><b className="block break-words text-[21px] font-extrabold leading-tight tracking-[-0.03em]">{title}</b><span className="mt-1 block text-[16px] leading-snug text-ink-soft">{text}</span></span>
    <ArrowRight size={24} className="shrink-0" />
  </Link>
);

const Money = ({ href, label, value, color }: { href: string; label: string; value: number; color: string }) => (
  <Link href={href} className={`min-w-0 rounded-[24px] p-[18px] ${color}`}><span className="block text-[15px] font-bold leading-snug">{label}</span><b className={`mt-1 block font-extrabold leading-none tracking-[-0.045em] ${value >= 1000 ? "text-[23px]" : "text-[30px] max-[359px]:text-[26px]"}`}>{money(value)}</b></Link>
);
