// app/(app)/pickups/page.tsx — returns: collect from the customer, give to the shop.
"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useAsync } from "@/lib/driver";
import { useLiveRefresh } from "@/lib/live";
import { getEarnings, getPickupHistory, getPickups, type Pickup } from "@/lib/pickups";
import { dateTime, isToday, money, timeOf } from "@/lib/format";
import { Button, EmptyState, ErrorState, Page, Skeleton, Tabs, TopBar } from "@/components/ui";
import { placeOf } from "@/components/trip";

async function load() {
  const [live, history, earnings] = await Promise.all([getPickups(), getPickupHistory(), getEarnings().catch(() => null)]);
  return { live, done: history.filter((p) => p.status === "DELIVERED"), pay: earnings?.pickupPay ?? null };
}

export default function PickupsPage() {
  const { data, error, reload, refresh } = useAsync(load, []);
  useLiveRefresh(refresh);
  const [tab, setTab] = useState<"todo" | "done">("todo");
  return (
    <>
      <TopBar title="Returns" />
      <Page>
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={3} height={200} /> : (
          <>
            <p className="text-[17px] leading-relaxed text-ink-muted">A customer sends something back. Collect it and give it to the shop.{data.pay ? ` You earn ${money(data.pay)} for each.` : ""}</p>
            <Tabs label="Which returns" value={tab} onChange={setTab} all={[{ id: "todo", label: `To do, ${data.live.length}` }, { id: "done", label: `Done, ${data.done.length}` }]} />
            {tab === "todo" ? (
              data.live.length === 0 ? <EmptyState title="No returns now" text="The app rings when the office gives you one." /> : data.live.map((p) => <PickupCard key={p.id} p={p} />)
            ) : data.done.length === 0 ? <EmptyState title="Nothing finished yet" text="Returns you give to a shop are here." /> : (
              <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">
                {data.done.map((p) => (
                  <li key={p.id}><Link href={`/pickups/${p.id}`} className="flex items-center justify-between gap-4 py-4">
                    <span className="min-w-0"><b className="block break-words text-[18px] font-extrabold leading-snug">{p.shop.name}</b><span className="block break-words text-[16px] leading-snug text-ink-muted">{p.returnNumber}, {isToday(p.timestamps.deliveredAt) ? timeOf(p.timestamps.deliveredAt) : dateTime(p.timestamps.deliveredAt)}</span></span>
                    <b className="shrink-0 text-[20px] font-extrabold">+{money(p.driverPay)}</b>
                  </Link></li>
                ))}
              </ul>
            )}
          </>
        )}
      </Page>
    </>
  );
}

function PickupCard({ p }: { p: Pickup }) {
  const toShop = p.status === "PICKED_UP";
  const failed = p.status === "FAILED";
  return (
    <article className={`rounded-[28px] p-5 ${failed ? "bg-danger-light" : toShop ? "bg-brand-light" : "bg-accent-light"}`}>
      <b className="text-[16px] font-extrabold">{p.returnNumber}</b>
      <h2 className="mt-1.5 text-balance break-words text-[29px] font-extrabold leading-[1.05] tracking-[-0.04em]">{toShop ? "Give it to the shop" : failed ? "Try again" : "Collect it from the customer"}</h2>
      <p className="mt-2.5 break-words text-[17px] font-bold leading-snug">{toShop ? p.shop.name : p.customer.name}</p>
      <p className="break-words text-[16px] leading-snug text-ink-soft">{(toShop ? p.shop.location : placeOf(p.customer, p.customer.city)) || "No address, call them"}</p>
      <p className="mt-1.5 break-words text-[16px] leading-snug text-ink-soft">{failed && p.failureReason ? p.failureReason : `${p.itemCount} item${p.itemCount === 1 ? "" : "s"}, ${p.reasonLabel.toLowerCase()}`}</p>
      <Button href={`/pickups/${p.id}`} size="md" iconRight={ArrowRight} className="mt-4 w-full">Open</Button>
    </article>
  );
}
