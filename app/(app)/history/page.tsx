// app/(app)/history/page.tsx — every trip and return that is finished.
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAsync } from "@/lib/driver";
import { finishedAt, getJobHistory } from "@/lib/jobs";
import { getPickupHistory } from "@/lib/pickups";
import { dayHeading, dayKey, money, timeOf, toDate } from "@/lib/format";
import { BackBar, EmptyState, ErrorState, Page, Skeleton, Tabs } from "@/components/ui";

const WORD: Record<string, string> = { DELIVERED: "delivered", RETURNED: "went back", CANCELLED: "refused" };

async function load() {
  const [jobs, pickups] = await Promise.all([getJobHistory(), getPickupHistory()]);
  return [
    ...jobs.filter((j) => WORD[j.status]).map((j) => ({ id: j.id, kind: "trip" as const, href: `/jobs/${j.id}`, at: finishedAt(j), title: j.customer.name, sub: `${j.jobNumber}, ${WORD[j.status]}`, pay: j.driverPay ?? 0 })),
    ...pickups.map((p) => ({ id: p.id, kind: "return" as const, href: `/pickups/${p.id}`, at: p.timestamps.deliveredAt ?? p.timestamps.createdAt, title: p.shop.name, sub: `${p.returnNumber}, ${p.status === "DELIVERED" ? "return given to the shop" : "stopped"}`, pay: p.driverPay })),
  ].sort((a, b) => (toDate(b.at)?.getTime() ?? 0) - (toDate(a.at)?.getTime() ?? 0));
}

export default function HistoryPage() {
  const { data, error, reload } = useAsync(load, []);
  const [show, setShow] = useState<"all" | "trip" | "return">("all");
  const days = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>>();
    for (const r of (data ?? []).filter((x) => show === "all" || x.kind === show)) {
      const d = toDate(r.at);
      const k = d ? dayKey(d) : "";
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return Array.from(map.entries());
  }, [data, show]);
  return (
    <>
      <BackBar title="Finished work" href="/profile" />
      <Page bottom="none">
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={5} height={70} /> : (
          <>
            <Tabs label="Show" value={show} onChange={setShow} all={[{ id: "all", label: "All" }, { id: "trip", label: "Trips" }, { id: "return", label: "Returns" }]} />
            {days.length === 0 ? <EmptyState title="Nothing finished yet" text="Your finished trips and returns are here." /> : days.map(([k, list]) => (
              <section key={k || "old"}>
                <h2 className="mb-1 mt-2 text-[16px] font-bold text-ink-muted">{k ? dayHeading(k) : "Earlier"}</h2>
                <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">{list.map((r) => (
                  <li key={r.id}><Link href={r.href} className="flex items-center justify-between gap-4 py-3.5"><span className="min-w-0"><b className="block break-words text-[18px] font-extrabold leading-snug">{r.title}</b><span className="block break-words text-[16px] leading-snug text-ink-muted">{r.sub}, {timeOf(r.at)}</span></span>{r.pay > 0 && <b className="shrink-0 text-[20px] font-extrabold">+{money(r.pay)}</b>}</Link></li>
                ))}</ul>
              </section>
            ))}
          </>
        )}
      </Page>
    </>
  );
}
