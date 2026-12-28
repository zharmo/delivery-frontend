// components/kit.tsx
//
// The pieces of every driver screen. The rules of this app:
//   one screen, one job, one big button at the bottom (where the thumb is)
//   the colour says what to do: orange = new trip or cash, mint = go to the
//   customer, green = finished, peach = something comes back
//   very big words, for a phone in the sun; nothing is ever cut off
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Banknote, Check, ChevronRight, Loader2, Navigation, Phone, User } from "lucide-react";
import { mapsHref, telHref } from "@/lib/format";
import { T } from "@/lib/lang";
import { officeChat, useOffice } from "@/lib/office";
import { fileUrl } from "@/lib/jobs";

/* ── the screen ─────────────────────────────────────────────────────── */

const TONES = {
  white: ["#FFFFFF", "bg-white text-ink"],
  night: ["#0E3B2A", "bg-brand text-white"],
  orange: ["#FF8F1F", "bg-accent text-ink"],
  mint: ["#DDF3E4", "bg-brand-light text-ink"],
  green: ["#06B263", "bg-brand-bright text-ink"],
  peach: ["#FFE3C2", "bg-accent-soft text-ink"],
  black: ["#101914", "bg-ink text-white"],
} as const;
export type Tone = keyof typeof TONES;

/** The whole phone in one colour. `foot` stays at the bottom, also on a small phone. */
export function Screen({ tone = "white", top, foot, children, middle }: { tone?: Tone; top?: React.ReactNode; foot?: React.ReactNode; children: React.ReactNode; middle?: boolean }) {
  const [hex, cls] = TONES[tone];
  useEffect(() => {
    document.body.style.background = hex;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", hex);
  }, [hex]);
  return (
    <main className={`flex min-h-[100dvh] flex-col px-5 pt-[max(16px,env(safe-area-inset-top))] ${cls}`}>
      {top}
      <div className={`flex flex-1 flex-col ${middle ? "justify-center py-8" : "pb-6"}`}>{children}</div>
      {foot && <div data-foot className={`sticky bottom-0 z-20 -mx-5 px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-3 ${cls}`}>{foot}</div>}
    </main>
  );
}

/* ── words ──────────────────────────────────────────────────────────── */

/** As big as the longest word allows: a long shop name gets smaller, it never breaks out. */
export function Huge({ children, max = 62, className = "", as: Tag = "h1" }: { children: string; max?: number; className?: string; as?: "h1" | "h2" | "p" }) {
  const longest = Math.max(...children.split(/\s+/).map((w) => w.length), 1);
  return <Tag className={`break-words font-extrabold leading-none tracking-[-0.05em] ${className}`} style={{ fontSize: `max(26px, min(${max}px, ${(max * 0.122).toFixed(2)}dvh, calc((min(100vw, 480px) - 44px) / ${(longest * 0.6).toFixed(2)})))` }}>{children}</Tag>;
}
export const Say = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <p className={`mt-3 break-words text-[20px] leading-[1.35] ${/font-/.test(className) ? "" : "font-medium"} ${className}`}>{children}</p>;
export const Kicker = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <p className={`mb-2 text-[20px] font-bold leading-snug ${className}`}>{children}</p>;

/** An amount over the whole screen. */
export const Amount = ({ children, max = 124 }: { children: string; max?: number }) => <p className="-ml-1 font-extrabold leading-[0.95] tracking-[-0.07em]" style={{ fontSize: `min(${max}px, ${(max * 0.122).toFixed(2)}dvh, calc((min(100vw, 480px) - 44px) / ${(children.length * 0.6).toFixed(2)}))` }}>{children}</p>;

/* ── buttons ────────────────────────────────────────────────────────── */

const LOOK = {
  dark: "bg-brand text-white active:bg-brand-deep",
  ink: "bg-ink text-white active:bg-ink-soft",
  orange: "bg-accent text-ink",
  mint: "bg-brand-light text-ink",
  grey: "bg-surface-sunken text-ink active:bg-line",
  white: "bg-white text-ink",
  night: "bg-[#1C513C] text-white",
  red: "bg-danger-soft text-danger",
};
type BigProps = { children: React.ReactNode; href?: string; onClick?: () => void; busy?: boolean; off?: boolean; look?: keyof typeof LOOK; tall?: boolean; type?: "button" | "submit"; icon?: React.ReactNode; className?: string };

/** The one big button. */
export function Big({ children, href, onClick, busy, off, look = "dark", tall, type = "button", icon, className = "" }: BigProps) {
  const cls = `flex w-full items-center justify-center gap-3 rounded-[40px] px-6 py-3 text-center font-extrabold leading-tight tracking-[-0.035em] ${tall ? "min-h-[100px] text-[28px] short:min-h-[80px]" : "min-h-[74px] text-[24px] max-[359px]:text-[21px] short:min-h-[64px]"} ${off ? "bg-[#E6EBE8] text-ink-muted" : LOOK[look]} ${className}`;
  const body = busy ? <Loader2 size={32} className="animate-spin" aria-label={T("One moment…")} /> : <>{icon}<span className="min-w-0 break-words">{children}</span></>;
  if (href && !off) return /^(https?:|tel:)/.test(href) ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>{body}</a> : <Link href={href} className={cls}>{body}</Link>;
  return <button type={type} onClick={onClick} disabled={off || busy} className={cls}>{body}</button>;
}

/** The second choice, only words. */
export const Small = ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => <button type="button" onClick={onClick} className="mt-1 min-h-[52px] w-full short:min-h-[46px] break-words px-3 py-2 text-[18px] font-bold leading-tight">{children}</button>;

/** Call and Map, side by side. */
export function CallMap({ phone, place, look = "grey" }: { phone: string | null | undefined; place: (string | null | undefined)[]; look?: "grey" | "white" }) {
  const cls = `flex min-h-[104px] min-w-0 flex-col items-center justify-center gap-2 rounded-[30px] short:min-h-[60px] short:flex-row short:gap-2.5 px-2 text-center text-[20px] font-extrabold leading-tight tracking-[-0.03em] max-[359px]:text-[17px] ${LOOK[look]}`;
  const map = mapsHref(...place);
  return (
    <div className="mb-3 grid grid-cols-2 gap-3">
      {phone ? <a href={telHref(phone)} className={cls}><Phone size={30} className="shrink-0 short:h-6 short:w-6" />{T("Call")}</a> : <span className={`${cls} text-ink-muted`}><Phone size={30} className="shrink-0 short:h-6 short:w-6" />{T("No phone")}</span>}
      {map ? <a href={map} target="_blank" rel="noreferrer" className={cls}><Navigation size={30} className="shrink-0 short:h-6 short:w-6" />{T("Map")}</a> : <span className={`${cls} text-ink-muted`}><Navigation size={30} className="shrink-0 short:h-6 short:w-6" />{T("No address")}</span>}
    </div>
  );
}

/** One of two answers, half of the screen each. */
export function Giant({ children, sub, icon, look, onClick, busy }: { children: React.ReactNode; sub?: string; icon: React.ReactNode; look: "dark" | "peach" | "mint" | "red"; onClick: () => void; busy?: boolean }) {
  const c = { dark: "bg-brand text-white", peach: "bg-accent-soft", mint: "bg-brand-light", red: "bg-danger-soft" }[look];
  return (
    <button type="button" onClick={onClick} disabled={busy} className={`flex min-h-[168px] flex-1 flex-col justify-between gap-4 rounded-[36px] p-6 text-left short:min-h-[112px] short:gap-2 short:p-4 short:pl-5 [&>svg]:short:h-9 [&>svg]:short:w-9 ${c}`}>
      {icon}
      <span className="min-w-0 break-words text-[34px] font-extrabold leading-none tracking-[-0.05em] max-[359px]:text-[28px] short:text-[27px]">{children}{sub && <span className="mt-2.5 block text-[18px] font-bold short:mt-1 short:text-[17px] leading-snug tracking-normal">{sub}</span>}</span>
    </button>
  );
}

/** One line of a list you choose from. */
export function Choice({ children, onClick, href }: { children: React.ReactNode; onClick?: () => void; href?: string }) {
  const cls = "flex min-h-[74px] w-full items-center justify-between short:min-h-[62px] gap-3 rounded-[28px] bg-surface-sunken px-6 py-3 text-left text-[22px] font-extrabold leading-tight tracking-[-0.035em] active:bg-brand-light";
  const body = <><span className="min-w-0 break-words">{children}</span><ChevronRight size={27} strokeWidth={2.8} className="shrink-0" /></>;
  return href ? <Link href={href} className={cls}>{body}</Link> : <button type="button" onClick={onClick} className={cls}>{body}</button>;
}

/* ── the top of a screen ────────────────────────────────────────────── */

const ROUND = "flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-black/10 text-[24px] font-extrabold";

export function Back({ children, onClick, href, light }: { children?: React.ReactNode; onClick?: () => void; href?: string; light?: boolean }) {
  const cls = `${ROUND} ${light ? "!bg-white/15" : ""}`;
  return (
    <header className="flex min-h-[52px] items-center gap-3.5">
      {href ? <Link href={href} aria-label={T("Back")} className={cls}><ArrowLeft size={25} strokeWidth={2.8} /></Link> : <button type="button" onClick={onClick} aria-label={T("Back")} className={cls}><ArrowLeft size={25} strokeWidth={2.8} /></button>}
      <b className="min-w-0 break-words text-[19px] font-extrabold leading-tight tracking-[-0.03em]">{children}</b>
    </header>
  );
}

/** The road of the trip: every stop, and the orange dot is where the driver goes now. */
export function Road({ now, stops, onHelp }: { now: number; stops: number; onHelp: () => void }) {
  return (
    <header className="flex min-h-[52px] items-center gap-3">
      <Link href="/dashboard" aria-label={T("Work")} className={ROUND}><ArrowLeft size={25} strokeWidth={2.8} /></Link>
      <div role="img" aria-label={T("Stop {now} of {all}", { now: now + 1, all: stops })} className="flex min-w-0 flex-1 items-center">
        {Array.from({ length: stops }, (_, i) => (
          <span key={i} className={`flex items-center ${i ? "flex-1" : ""}`}>
            {i > 0 && <span className={`h-1.5 min-w-1 flex-1 ${i <= now ? "bg-brand" : "bg-[#C9D3CD]"}`} />}
            {i < now ? <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Check size={17} strokeWidth={4} /></span> : <span className={`shrink-0 rounded-full ${i === now ? "h-9 w-9 border-[6px] border-brand bg-accent" : "h-7 w-7 bg-[#C9D3CD]"}`} />}
          </span>
        ))}
      </div>
      <button type="button" onClick={onHelp} aria-label={T("Help")} className={ROUND}>?</button>
    </header>
  );
}

const Scooter = ({ size = 27 }: { size?: number; strokeWidth?: number }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><circle cx="5.5" cy="17.5" r="3.5" /><circle cx="18.5" cy="17.5" r="3.5" /><path d="M15 6h2.5l3 11.5M5.5 17.5 9 10h8M9 17.5h6" /></svg>;

/** Work, Money, Me. Hidden during a trip. */
export function Tabs() {
  const path = usePathname();
  const all = [["/dashboard", T("Work"), Scooter], ["/earnings", T("Money"), Banknote], ["/profile", T("Me"), User]] as const;
  return (
    <nav aria-label={T("Menu")} className="-mx-2 grid grid-cols-3 gap-2">
      {all.map(([href, label, Icon]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`flex min-h-[70px] min-w-0 flex-col short:min-h-[60px] items-center justify-center gap-1 rounded-[26px] text-[16px] font-extrabold leading-tight ${path === href ? "bg-brand text-white" : "text-ink"}`}><Icon size={27} strokeWidth={2.4} />{label}</Link>)}
    </nav>
  );
}

/* ── products ───────────────────────────────────────────────────────── */

export function Photo({ src, name, className = "" }: { src: string | null | undefined; name: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  const url = fileUrl(src);
  // eslint-disable-next-line @next/next/no-img-element
  return url && !broken ? <img src={url} alt={name} onError={() => setBroken(true)} className={`bg-surface-sunken object-cover ${className}`} /> : <span aria-hidden="true" className={`flex items-center justify-center bg-surface-sunken p-2 text-center text-[26px] font-extrabold text-ink-muted ${className}`}>{name.slice(0, 1).toUpperCase()}</span>;
}

export interface TileItem {
  id: string;
  name: string;
  sub: string;
  image: string | null | undefined;
}

/** Products as big pictures. Touch one to mark it. */
export function Tiles({ items, on, onTap, mark = "tick" }: { items: TileItem[]; on: (id: string) => boolean; onTap: (id: string) => void; mark?: "tick" | "back" }) {
  return (
    <ul className={`mt-6 grid gap-x-3.5 short:mt-4 gap-y-6 ${items.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" aria-pressed={on(it.id)} onClick={() => onTap(it.id)} className="block w-full text-left">
            <span className="relative block">
              <Photo src={it.image} name={it.name} className={`w-full rounded-[28px] ${items.length === 1 ? "h-[260px] short:h-[190px]" : "h-[180px] short:h-[140px]"}`} />
              {on(it.id) && <><span className={`absolute inset-0 rounded-[28px] border-[7px] ${mark === "tick" ? "border-brand-bright" : "border-accent-tint"}`} /><span className={`absolute -bottom-1 -right-1 flex h-[58px] w-[58px] items-center justify-center rounded-full text-white ${mark === "tick" ? "bg-brand" : "bg-accent-tint"}`}>{mark === "tick" ? <Check size={34} strokeWidth={3.4} /> : <ArrowLeft size={32} strokeWidth={3.2} />}</span></>}
            </span>
            <b className="mt-3 block break-words text-[20px] font-extrabold leading-tight tracking-[-0.03em]">{it.name}</b>
            <span className="mt-0.5 block break-words text-[17px] font-bold leading-snug">{it.sub}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ── forms, waiting, problems ───────────────────────────────────────── */

export const INPUT = "block w-full rounded-[22px] bg-surface-sunken px-5 py-4 text-[20px] font-bold outline-none focus:ring-[3px] focus:ring-brand";

export const Wrong = ({ children }: { children: string | null }) => (children ? <p role="alert" className="mb-3 break-words rounded-[22px] bg-danger-soft px-5 py-4 text-[18px] font-bold leading-snug text-danger">{children}</p> : null);

export const Wait = () => <Screen middle><span className="self-center"><Loader2 size={54} strokeWidth={2.6} className="animate-spin text-brand" aria-label={T("One moment…")} /></span></Screen>;

export const Problem = ({ text, again, foot }: { text: string; again: () => void; foot?: React.ReactNode }) => (
  <Screen middle foot={<><Big onClick={again}>{T("Try again")}</Big>{foot}</>}><Huge max={52}>{T("This didn't load")}</Huge><Say>{T(text)}</Say></Screen>
);

/** Help from any place: call the office. `more` = things of this trip. */
export function Help({ onClose, more }: { onClose: () => void; more?: React.ReactNode }) {
  const office = useOffice();
  const chat = officeChat(office);
  return (
    <Screen tone="night" top={<Back light onClick={onClose}>{T("Back")}</Back>} foot={
      <div className="space-y-3">
        {more}
        {office.phone && <Big href={telHref(office.phone)} look="orange" tall icon={<Phone size={34} className="shrink-0" />}>{T("Call the office")}</Big>}
        {chat && <Big href={chat} look="night">WhatsApp</Big>}
      </div>}>
      <Huge className="mt-8">{T("Need help?")}</Huge>
      <Say>{office.phone || chat ? T("The office sees your trip.") : T("The number of the office is not in the app yet. Use the number they gave you.")}</Say>
    </Screen>
  );
}
