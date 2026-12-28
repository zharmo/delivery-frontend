// app/(app)/notifications/page.tsx — news from the office, newest first.
// Opening this page marks everything as seen.
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { getNotifications, lastSeen, markSeen, newsText, useAsync } from "@/lib/driver";
import { useLiveRefresh, wanted } from "@/lib/live";
import { ago, toDate } from "@/lib/format";
import { T } from "@/lib/lang";
import { Back, Huge, Problem, Say, Screen, Wait } from "@/components/kit";

export default function NewsPage() {
  const { data, error, reload, refresh } = useAsync(getNotifications, []);
  useLiveRefresh(refresh);
  const [before] = useState(() => (typeof window === "undefined" ? 0 : lastSeen()));
  useEffect(() => {
    if (data) markSeen();
  }, [data]);
  if (error && !data) return <Problem text={error} again={reload} />;
  if (!data) return <Wait />;
  const list = data.filter(wanted);
  return (
    <Screen top={<Back href="/profile">{T("Me")}</Back>}>
      <Huge max={52} className="mb-6 mt-5">{T("News")}</Huge>
      {list.length === 0 && <Say>{T("Nothing yet.")}</Say>}
      <ul className="space-y-2.5">
        {list.map((n) => {
          const cls = `flex items-center justify-between gap-3 rounded-[26px] px-5 py-4 ${(toDate(n.at)?.getTime() ?? 0) > before ? "bg-accent-soft" : "bg-surface-sunken"}`;
          const x = newsText(n);
          const body = <><span className="min-w-0"><b className="block break-words text-[20px] font-extrabold leading-tight tracking-[-0.03em]">{x.title}</b><span className="mt-0.5 block break-words text-[17px] leading-snug">{[x.body, ago(n.at)].filter(Boolean).join(", ")}</span></span>{n.link && <ChevronRight size={25} strokeWidth={2.6} className="shrink-0" />}</>;
          return <li key={n.id}>{n.link ? <Link href={n.link} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
        })}
      </ul>
    </Screen>
  );
}
