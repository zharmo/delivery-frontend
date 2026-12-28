// components/AppShell.tsx
//
// The signed-in frame: checks there is a sign-in and listens for news from
// the office. New work rings; on the Work screen it opens by itself, during
// a trip it is only a small orange line, so nobody loses their place.
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { getToken } from "@/lib/api";
import { newsText, type DriverNotification } from "@/lib/driver";
import { ring, useOfficeNews } from "@/lib/live";
import { T } from "@/lib/lang";
import { Wait } from "./kit";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [news, setNews] = useState<DriverNotification | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (getToken()) setReady(true);
    else router.replace("/login");
  }, [router]);

  useOfficeNews(ready, (n) => {
    ring();
    if (n.link && (n.kind === "trip" || n.kind === "pickup") && window.location.pathname === "/dashboard") setOpen(n.link);
    else setNews(n);
  });
  useEffect(() => {
    if (!open) return;
    router.push(open);
    setOpen(null);
  }, [open, router]);

  // The line goes away when the driver opens it, or after half a minute.
  useEffect(() => {
    if (!news) return;
    if (news.link === pathname) return setNews(null);
    const t = setTimeout(() => setNews(null), 30_000);
    return () => clearTimeout(t);
  }, [news, pathname]);

  if (!ready) return <Wait />;
  const x = news && newsText(news);
  return (
    <>
      {x && news && (
        <>
          <div role="alert" className="fixed left-1/2 top-0 z-[70] w-full max-w-[480px] -translate-x-1/2 px-3 pt-[max(12px,env(safe-area-inset-top))]">
            <div className="flex min-h-[72px] items-center gap-2.5 rounded-[26px] border-[3px] border-ink bg-accent py-2 pl-5 pr-2 text-ink">
              <span className="min-w-0 flex-1"><b className="block break-words text-[20px] font-extrabold leading-tight tracking-[-0.03em]">{x.title}</b>{x.body && <span className="block break-words text-[16px] font-bold leading-snug">{x.body}</span>}</span>
              {news.link && <Link href={news.link} onClick={() => setNews(null)} aria-label={T("Open")} className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-ink text-white"><ArrowRight size={26} strokeWidth={2.8} /></Link>}
              <button type="button" onClick={() => setNews(null)} aria-label={T("Close")} className="flex h-[52px] w-11 shrink-0 items-center justify-center"><X size={25} strokeWidth={2.8} /></button>
            </div>
          </div>
          {/* room for the line, so it doesn't cover the top of the screen */}
          <div className="h-[92px]" />
        </>
      )}
      {children}
    </>
  );
}
