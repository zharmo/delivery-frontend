// app/(app)/earnings/page.tsx — Money. Two things that are never mixed:
//   the customers' cash the driver holds, which goes to the office
//   the driver's own pay, which the office still has to give
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useAsync } from "@/lib/driver";
import { useLiveRefresh } from "@/lib/live";
import { getEarnings, type LedgerEntry } from "@/lib/pickups";
import { dateTime, dayHeading, dayKey, money, timeOf, toDate } from "@/lib/format";
import { EmptyState, ErrorState, Label, Page, Row, Skeleton, Tabs, TopBar } from "@/components/ui";

type Show = "all" | "earned" | "cash" | "paid";
const FIRST = 20;

export default function MoneyPage() {
  const { data, error, reload, refresh } = useAsync(getEarnings, []);
  useLiveRefresh(refresh);
  const [show, setShow] = useState<Show>("all");
  const [more, setMore] = useState(false);

  const rows = useMemo(() => (data?.ledger ?? []).filter((l) => show === "all" || (show === "cash" ? l.kind.startsWith("cash_") : l.kind === show)), [data, show]);
  const days = useMemo(() => {
    const map = new Map<string, LedgerEntry[]>();
    for (const r of more ? rows : rows.slice(0, FIRST)) {
      const d = toDate(r.at);
      const k = d ? dayKey(d) : "";
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return Array.from(map.entries());
  }, [rows, more]);

  return (
    <>
      <TopBar title="Money" />
      <Page>
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={3} height={190} /> : (
          <>
            <section className={`rounded-[28px] p-5 ${data.cash.toHandOver > 0 ? "bg-accent-soft" : "bg-surface-sunken"}`}>
              <h2 className="text-[18px] font-bold">Cash to give to the office</h2>
              <p className="mt-1 text-[56px] font-extrabold leading-none tracking-[-0.055em] max-[359px]:text-[46px]">{money(data.cash.toHandOver)}</p>
              <p className="mt-3 text-[17px] leading-snug">{data.cash.toHandOver > 0 ? `This is the customers' money, not yours.${data.cash.oldestUnhandedAt ? ` The oldest is from ${dateTime(data.cash.oldestUnhandedAt)}.` : ""}` : "You hold no cash."}</p>
            </section>
            <section className="rounded-[28px] bg-brand-light p-5">
              <h2 className="text-[18px] font-bold">The office gives you</h2>
              <p className="mt-1 text-[56px] font-extrabold leading-none tracking-[-0.055em] max-[359px]:text-[46px]">{money(data.pay.owed)}</p>
              <p className="mt-3 text-[17px] leading-snug">{data.pay.lastPaidAt ? `You were paid last on ${dateTime(data.pay.lastPaidAt)}.` : "You were not paid yet."}</p>
              <div className="mt-5 space-y-2">
                <Row label={<span className="text-ink-soft">Earned today</span>} value={money(data.pay.today)} />
                <Row label={<span className="text-ink-soft">This week</span>} value={money(data.pay.week)} />
                <Row label={<span className="text-ink-soft">This month</span>} value={money(data.pay.month)} />
              </div>
            </section>
            <p className="text-[16px] leading-relaxed text-ink-muted">You earn {data.payPercent}% of each delivery fee{data.pickupPay ? `, and ${money(data.pickupPay)} for each return` : ""}.</p>

            <Label className="mt-4">What happened</Label>
            <Tabs label="Show" value={show} onChange={(v) => { setShow(v); setMore(false); }} all={[{ id: "all", label: "All" }, { id: "earned", label: "Earned" }, { id: "cash", label: "Cash" }, { id: "paid", label: "Paid to you" }]} />
            {rows.length === 0 ? <EmptyState title="Nothing yet" text="Your trips, cash and pay are here." /> : days.map(([k, list]) => (
              <section key={k || "old"}>
                <h3 className="mb-1 mt-2 text-[16px] font-bold text-ink-muted">{k ? dayHeading(k) : "Earlier"}</h3>
                <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">{list.map((r, i) => <li key={`${r.kind}${r.ref}${i}`}><Entry r={r} /></li>)}</ul>
              </section>
            ))}
            {!more && rows.length > FIRST && <button type="button" onClick={() => setMore(true)} className="min-h-[56px] rounded-full bg-surface-sunken text-[17px] font-extrabold">Show all {rows.length}</button>}
          </>
        )}
      </Page>
    </>
  );
}

function Entry({ r }: { r: LedgerEntry }) {
  const fee = /\(delivery fee, refused\)/.test(r.label);
  const label = r.label.replace(/\s*\(delivery fee, refused\)/, "");
  const [title, sign] = r.kind === "earned" ? [/^Return pickup/i.test(label) ? label.replace(/^Return pickup/i, "Return") : `Trip ${label}`, "+"] : r.kind === "cash_collected" ? [`${fee ? "Delivery money" : "Cash"} from ${label}`, "+"] : r.kind === "cash_handed" ? ["Cash given to the office", "−"] : ["Paid to you", ""];
  const what = { earned: "You earned", cash_collected: "Goes to the office", cash_handed: r.by ? `Taken by ${r.by}` : "Receipt", paid: r.by ? `From ${r.by}` : "From the office" }[r.kind];
  const body = (
    <span className="flex items-center justify-between gap-4 py-3.5">
      <span className="min-w-0"><b className="block break-words text-[18px] font-extrabold leading-snug">{title}</b><span className="block break-words text-[16px] leading-snug text-ink-muted">{[timeOf(r.at), what, r.note && r.kind !== "earned" ? r.note : null].filter(Boolean).join(", ")}</span></span>
      <span className="flex shrink-0 items-center gap-1 text-[20px] font-extrabold tabular-nums">{sign}{money(r.amount)}{r.kind === "cash_handed" && r.ref && <ChevronRight size={21} />}</span>
    </span>
  );
  return r.kind === "cash_handed" && r.ref ? <Link href={`/earnings/handover/${r.ref}`}>{body}</Link> : body;
}
