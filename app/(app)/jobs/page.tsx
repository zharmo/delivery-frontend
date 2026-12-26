// app/(app)/jobs/page.tsx — Trips: still in your hands, and finished today.
"use client";

import Link from "next/link";
import { useState } from "react";
import { useAsync } from "@/lib/driver";
import { finishedAt, getJobHistory, getLiveJobs } from "@/lib/jobs";
import { useLiveRefresh } from "@/lib/live";
import { isToday, money, timeOf, toDate } from "@/lib/format";
import { EmptyState, ErrorState, Page, Skeleton, Tabs, TopBar } from "@/components/ui";
import TripCard from "@/components/TripCard";

async function loadTrips() {
  const [live, history] = await Promise.all([getLiveJobs(), getJobHistory()]);
  const time = (v: string | null | undefined) => toDate(v)?.getTime() ?? 0;
  return { live, done: history.filter((j) => (j.status === "DELIVERED" || j.status === "RETURNED") && isToday(finishedAt(j))).sort((a, b) => time(finishedAt(b)) - time(finishedAt(a))) };
}

export default function TripsPage() {
  const { data, error, reload, refresh } = useAsync(loadTrips, []);
  useLiveRefresh(refresh);
  const [tab, setTab] = useState<"now" | "done">("now");
  return (
    <>
      <TopBar title="Trips" />
      <Page>
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={3} height={220} /> : (
          <>
            <Tabs label="Which trips" value={tab} onChange={setTab} all={[{ id: "now", label: `Now, ${data.live.length}` }, { id: "done", label: `Done today, ${data.done.length}` }]} />
            {tab === "now" ? (
              data.live.length === 0 ? <EmptyState title="No trip now" text="Keep this app open. It rings when the office gives you a trip." /> : data.live.map((j) => <TripCard key={j.id} job={j} />)
            ) : data.done.length === 0 ? (
              <EmptyState title="Nothing finished yet" text="The trips you finish today are here." />
            ) : (
              <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">
                {data.done.map((j) => (
                  <li key={j.id}>
                    <Link href={`/jobs/${j.id}`} className="flex items-center justify-between gap-4 py-4">
                      <span className="min-w-0"><b className="block break-words text-[18px] font-extrabold leading-snug">{j.customer.name}</b><span className="block break-words text-[16px] leading-snug text-ink-muted">{j.jobNumber}, {j.status === "DELIVERED" ? "delivered" : "went back"} {timeOf(finishedAt(j))}</span></span>
                      <b className="shrink-0 text-[20px] font-extrabold">{(j.driverPay ?? 0) > 0 ? `+${money(j.driverPay)}` : ""}</b>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Page>
    </>
  );
}
