// components/AppShell.tsx
//
// The signed-in frame: checks there is a sign-in, listens for news from the
// office on every screen, and shows the five tabs. Detail screens hide the
// tabs, so their own big button is at the bottom.
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ClipboardList, Home, RotateCcw, User, Wallet, X } from "lucide-react";
import { getToken } from "@/lib/api";
import type { DriverNotification } from "@/lib/driver";
import { ring, useOfficeNews } from "@/lib/live";
import { FullLoader } from "./ui";

const TABS = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/jobs", label: "Trips", icon: ClipboardList },
  { href: "/pickups", label: "Returns", icon: RotateCcw },
  { href: "/earnings", label: "Money", icon: Wallet },
  { href: "/profile", label: "Me", icon: User },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [news, setNews] = useState<DriverNotification | null>(null);

  useEffect(() => {
    if (getToken()) setReady(true);
    else router.replace("/login");
  }, [router]);

  useOfficeNews(ready, (n) => {
    ring();
    setNews(n);
  });

  // The message goes away when the driver opens it, or after half a minute.
  useEffect(() => {
    if (!news) return;
    if (news.link === pathname) return setNews(null);
    const t = setTimeout(() => setNews(null), 30_000);
    return () => clearTimeout(t);
  }, [news, pathname]);

  if (!ready) return <FullLoader />;

  return (
    <>
      {news && (
        <div role="alert" className="fixed left-1/2 top-0 z-[70] w-full max-w-[560px] -translate-x-1/2 p-3">
          <div className="flex items-center gap-3 rounded-[24px] bg-accent p-3 pl-5 text-ink">
            <div className="min-w-0 flex-1">
              <b className="block break-words text-[20px] font-extrabold leading-tight tracking-[-0.03em]">{news.title}</b>
              {news.body && <span className="mt-0.5 block break-words text-[15px] font-semibold leading-snug">{news.body}</span>}
            </div>
            {news.link && <Link href={news.link} onClick={() => setNews(null)} aria-label="Open" className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-brand text-white"><ArrowRight size={24} /></Link>}
            <button type="button" onClick={() => setNews(null)} aria-label="Close" className="flex h-11 w-9 shrink-0 items-center justify-center"><X size={21} /></button>
          </div>
        </div>
      )}
      {/* room for the message, so it doesn't cover the top of the screen */}
      {news && <div className="h-[92px]" />}
      {children}
      {TABS.some((t) => t.href === pathname) && (
        <nav aria-label="Main" className="pb-safe fixed bottom-0 left-1/2 z-40 grid w-full max-w-[560px] -translate-x-1/2 grid-cols-5 border-t-2 border-line-soft bg-white px-1 pt-2">
          {TABS.map((t) => {
            const on = pathname === t.href;
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className="flex min-h-[56px] flex-col items-center gap-1 text-[14px] font-bold">
                <span className={`flex h-9 w-[54px] items-center justify-center rounded-full ${on ? "bg-brand-light" : ""}`}><t.icon size={22} strokeWidth={on ? 2.5 : 2} /></span>
                {t.label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
