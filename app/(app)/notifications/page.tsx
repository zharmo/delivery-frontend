// app/(app)/notifications/page.tsx — news from the office, newest first.
// Opening this page marks everything as seen.
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Settings } from "lucide-react";
import { getNotifications, lastSeen, markSeen, useAsync } from "@/lib/driver";
import { useLiveRefresh, wanted } from "@/lib/live";
import { ago, toDate } from "@/lib/format";
import { BackBar, EmptyState, ErrorState, Page, Skeleton } from "@/components/ui";

export default function NotificationsPage() {
  const { data, error, reload, refresh } = useAsync(getNotifications, []);
  useLiveRefresh(refresh);
  const [before] = useState(() => (typeof window === "undefined" ? 0 : lastSeen()));
  useEffect(() => {
    if (data) markSeen();
  }, [data]);
  const list = (data ?? []).filter(wanted);
  return (
    <>
      <BackBar title="News" right={<Link href="/profile/notifications" aria-label="Sound and news" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-sunken"><Settings size={21} /></Link>} />
      <Page bottom="none">
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={5} height={80} /> : list.length === 0 ? <EmptyState title="No news" text="New trips, returns and money are here." /> : (
          <ul className="space-y-2.5">
            {list.map((n) => {
              const fresh = (toDate(n.at)?.getTime() ?? 0) > before;
              const cls = `flex items-center justify-between gap-3 rounded-[22px] p-[18px] ${fresh ? "bg-accent-light" : "bg-surface-sunken"}`;
              const body = <><span className="min-w-0"><b className="block break-words text-[18px] font-extrabold leading-snug">{n.title}</b>{n.body && <span className="mt-0.5 block break-words text-[16px] leading-snug text-ink-soft">{n.body}</span>}<span className="mt-1 block text-[15px] text-ink-muted">{fresh ? "New, " : ""}{ago(n.at)}</span></span>{n.link && <ChevronRight size={22} className="shrink-0" />}</>;
              return <li key={n.id}>{n.link ? <Link href={n.link} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
            })}
          </ul>
        )}
      </Page>
    </>
  );
}
