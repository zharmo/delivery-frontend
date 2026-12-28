// app/(app)/history/page.tsx — every trip and return that is finished.
"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAsync } from "@/lib/driver";
import { finishedAt, getJobHistory } from "@/lib/jobs";
import { getPickupHistory } from "@/lib/pickups";
import { dayHeading, dayKey, money, timeOf, toDate } from "@/lib/format";
import { T } from "@/lib/lang";
import { Back, Huge, Problem, Say, Screen, Wait } from "@/components/kit";

const WORD: Record<string, string> = { DELIVERED: "Delivered", RETURNED: "It went back", CANCELLED: "They kept nothing" };

async function load() {
  const [jobs, pickups] = await Promise.all([getJobHistory(), getPickupHistory()]);
  return [
    ...jobs.filter((j) => WORD[j.status]).map((j) => ({ id: j.id, href: `/jobs/${j.id}`, at: finishedAt(j), title: j.customer.name, sub: `${j.jobNumber}, ${T(WORD[j.status])}`, pay: j.driverPay ?? 0 })),
    ...pickups.filter((p) => p.status === "DELIVERED").map((p) => ({ id: p.id, href: `/pickups/${p.id}`, at: p.timestamps.deliveredAt, title: p.shop.name, sub: `${p.returnNumber}, ${T("Return")}`, pay: p.driverPay })),
  ].sort((a, b) => (toDate(b.at)?.getTime() ?? 0) - (toDate(a.at)?.getTime() ?? 0));
}

export default function HistoryPage() {
  const { data, error, reload } = useAsync(load, []);
  const days = useMemo(() => {
    const map = new Map<string, NonNullable<typeof data>>();
    for (const r of data ?? []) {
      const d = toDate(r.at);
      const k = d ? dayKey(d) : "";
      map.set(k, [...(map.get(k) ?? []), r]);
    }
    return Array.from(map.entries());
  }, [data]);
  if (error && !data) return <Problem text={error} again={reload} />;
  if (!data) return <Wait />;
  return (
    <Screen top={<Back href="/profile">{T("Me")}</Back>}>
      <Huge max={52} className="mt-5">{T("Finished trips")}</Huge>
      {days.length === 0 && <Say>{T("Nothing yet.")}</Say>}
      {days.map(([k, list]) => (
        <section key={k || "old"}>
          <h2 className="mb-2 mt-6 short:mt-3 text-[18px] font-bold">{k ? dayHeading(k) : T("Earlier")}</h2>
          <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">{list.map((r) => (
            <li key={r.id}><Link href={r.href} className="flex items-center justify-between gap-3 py-3.5"><span className="min-w-0"><b className="block break-words text-[19px] font-extrabold leading-tight tracking-[-0.03em]">{r.title}</b><span className="block break-words text-[17px] leading-snug">{r.sub}, {timeOf(r.at)}</span></span>{r.pay > 0 && <b className="shrink-0 text-[21px] font-extrabold tracking-[-0.035em]">+{money(r.pay)}</b>}</Link></li>
          ))}</ul>
        </section>
      ))}
    </Screen>
  );
}
