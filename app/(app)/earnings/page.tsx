// app/(app)/earnings/page.tsx — Money. Two amounts that are never mixed:
//   orange  the customers' cash the driver holds: it goes to the office
//   mint    the driver's own pay: the office gives it
"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useAsync } from "@/lib/driver";
import { useLiveRefresh } from "@/lib/live";
import { getEarnings, type LedgerEntry } from "@/lib/pickups";
import { cash, dateTime, dayHeading, dayKey, money, timeOf, toDate } from "@/lib/format";
import { T } from "@/lib/lang";
import { Amount, Problem, Say, Screen, Tabs, Wait } from "@/components/kit";

const FIRST = 12;

export default function MoneyPage() {
  const { data, error, reload, refresh } = useAsync(getEarnings, []);
  useLiveRefresh(refresh);
  const [all, setAll] = useState(false);
  const days = useMemo(() => {
    const map = new Map<string, LedgerEntry[]>();
    for (const r of (data?.ledger ?? []).slice(0, all ? undefined : FIRST)) {
      const d = toDate(r.at);
      const k = d ? dayKey(d) : "";
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return Array.from(map.entries());
  }, [data, all]);

  if (error && !data) return <Problem text={error} again={reload} foot={<Tabs />} />;
  if (!data) return <Wait />;
  const hold = data.cash.toHandOver;
  return (
    <Screen foot={<Tabs />}>
      <section className={`-mx-5 -mt-[max(16px,env(safe-area-inset-top))] px-6 pb-6 pt-[max(30px,env(safe-area-inset-top))] ${hold > 0 ? "bg-accent" : "bg-surface-sunken"}`}>
        <h1 className="mb-1 text-[21px] font-extrabold tracking-[-0.03em]">{T("Give to the office")}</h1>
        <Amount max={96}>{cash(hold)}</Amount>
        <p className="mt-2 text-[18px] font-bold leading-snug">{hold > 0 ? T("The customers' cash. It is not yours.") : T("You hold no cash.")}</p>
      </section>
      <section className="-mx-5 bg-brand-light px-6 py-6">
        <h2 className="mb-1 text-[21px] font-extrabold tracking-[-0.03em]">{T("The office gives you")}</h2>
        <Amount max={62}>{money(data.pay.owed)}</Amount>
        <p className="mt-2 text-[18px] font-bold leading-snug">{T("Today {a}, this month {b}", { a: money(data.pay.today), b: money(data.pay.month) })}</p>
        {data.pay.lastPaidAt && <p className="text-[17px] leading-snug">{T("Paid last: {when}", { when: dateTime(data.pay.lastPaidAt) })}</p>}
      </section>
      {days.length === 0 && <Say>{T("Your trips and your money come here.")}</Say>}
      {days.map(([k, list]) => (
        <section key={k || "old"}>
          <h3 className="mb-2 mt-6 short:mt-3 text-[18px] font-bold">{k ? dayHeading(k) : T("Earlier")}</h3>
          <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">{list.map((r, i) => <li key={`${r.kind}${r.ref}${i}`}><Entry r={r} /></li>)}</ul>
        </section>
      ))}
      {!all && data.ledger.length > FIRST && <button type="button" onClick={() => setAll(true)} className="mt-5 min-h-[60px] rounded-full bg-surface-sunken text-[19px] font-extrabold">{T("Show all")}</button>}
    </Screen>
  );
}

function Entry({ r }: { r: LedgerEntry }) {
  const number = r.label.match(/[A-Z]{2,4}-\d+/)?.[0] ?? "";
  const back = /return/i.test(r.label);
  const [title, sub, sign] = {
    earned: [T("You earned"), `${back ? T("Return") : T("Trip")} ${number}`, "+"],
    cash_collected: [/delivery fee, refused/.test(r.label) ? T("Delivery money you took") : T("Cash you took"), number, ""],
    cash_handed: [T("You gave cash to the office"), r.by ?? "", "−"],
    paid: [T("The office paid you"), r.by ?? "", ""],
  }[r.kind];
  const body = (
    <span className="flex items-center justify-between gap-3 py-3.5">
      <span className="min-w-0"><b className="block break-words text-[19px] font-extrabold leading-tight tracking-[-0.03em]">{title}</b><span className="block break-words text-[17px] leading-snug">{[sub, timeOf(r.at)].filter(Boolean).join(", ")}</span></span>
      <span className="flex shrink-0 items-center gap-1 text-[21px] font-extrabold tracking-[-0.035em]">{sign}{money(r.amount)}{r.kind === "cash_handed" && r.ref && <ChevronRight size={22} />}</span>
    </span>
  );
  return r.kind === "cash_handed" && r.ref ? <Link href={`/earnings/handover/${r.ref}`}>{body}</Link> : body;
}
