// app/(app)/profile/page.tsx — Me: working or not, my details, sign out.
"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { DUTY, errorText, getProfile, logout, setAvailability, useAsync, VEHICLES, type DutyStatus } from "@/lib/driver";
import { getEarnings } from "@/lib/pickups";
import { money } from "@/lib/format";
import { Avatar, Button, ErrorState, Label, Page, Sheet, Skeleton, TopBar, useToast } from "@/components/ui";

const MENU = [
  { href: "/profile/details", title: "My phone and vehicle" },
  { href: "/profile/notifications", title: "Sound and news" },
  { href: "/history", title: "Finished work" },
  { href: "/profile/password", title: "Change my password" },
  { href: "/support", title: "Help" },
];

export default function ProfilePage() {
  const { data, error, reload, setData } = useAsync(async () => {
    const [profile, earnings] = await Promise.all([getProfile(), getEarnings().catch(() => null)]);
    return { profile, cash: earnings?.cash.toHandOver ?? 0 };
  }, []);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [open, setOpen] = useState(false);
  const toast = useToast();

  async function duty(s: DutyStatus) {
    if (!data || data.profile.status === s) return;
    setBusy(true);
    try {
      const r = await setAvailability(s);
      setData({ ...data, profile: { ...data.profile, status: r.status } });
    } catch (e) {
      toast.show(errorText(e), "danger");
    } finally {
      setBusy(false);
    }
  }

  const p = data?.profile;
  const vehicle = [VEHICLES.find((v) => v.value === p?.vehicleType)?.label ?? p?.vehicleType, p?.vehicleNumber].filter(Boolean).join(", ");
  return (
    <>
      {toast.node}
      <TopBar title="Me" />
      <Page>
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data || !p ? <Skeleton rows={3} /> : (
          <>
            <div className="flex items-center gap-4">
              <Avatar name={p.name} size={72} />
              <div className="min-w-0"><p className="break-words text-[26px] font-extrabold leading-tight tracking-[-0.035em]">{p.name}</p><p className="break-words text-[16px] leading-snug text-ink-muted">{[p.phone, vehicle, p.assignedLocation].filter(Boolean).join(", ")}</p></div>
            </div>

            <section className="mt-3">
              <Label className="mb-3">Now I am</Label>
              <div role="radiogroup" aria-label="Now I am" className="grid grid-cols-3 gap-2">
                {(["ACTIVE", "BUSY", "OFFLINE"] as DutyStatus[]).map((s) => <button key={s} type="button" role="radio" aria-checked={p.status === s} disabled={busy} onClick={() => duty(s)} className={`min-h-[60px] rounded-[18px] border-2 px-1 text-[17px] font-extrabold ${p.status === s ? "border-brand bg-brand-light" : "border-line"}`}>{DUTY[s].label}</button>)}
              </div>
              <p className="mt-2.5 text-[16px] leading-snug text-ink-muted">{p.status in DUTY ? DUTY[p.status as DutyStatus].help : "The office set this."}</p>
            </section>

            <ul className="mt-3 divide-y-2 divide-line-soft border-y-2 border-line-soft">
              {MENU.map((m) => <li key={m.href}><Link href={m.href} className="flex min-h-[64px] items-center justify-between gap-4 text-[19px] font-extrabold tracking-[-0.02em]">{m.title}<ChevronRight size={23} className="shrink-0" /></Link></li>)}
            </ul>
            <Button onClick={() => setOpen(true)} variant="danger-soft" className="w-full">Sign out</Button>

            <Sheet open={open} onClose={() => setOpen(false)} title="Sign out?" footer={<Button onClick={() => { setLeaving(true); void logout(); }} loading={leaving} variant="danger" className="w-full">Yes, sign out</Button>}>
              <p className={`rounded-[20px] p-[18px] text-[18px] leading-snug ${data.cash > 0 ? "bg-accent-soft font-bold" : "bg-surface-sunken"}`}>{data.cash > 0 ? `You still hold ${money(data.cash)} of the customers. Give it to the office first.` : "You hold no cash. The app doesn't ring when you are signed out."}</p>
            </Sheet>
          </>
        )}
      </Page>
    </>
  );
}
