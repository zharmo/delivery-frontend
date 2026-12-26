// components/ui.tsx
//
// The pieces every driver screen is built from. Used with one hand, outside,
// in the sun: main buttons are 60px high, no text is smaller than 14px, no
// word is cut off, and the cash to take is the biggest thing on the screen.
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Bell, Check, Navigation, Phone, X } from "lucide-react";
import { initials, mapsHref, telHref } from "@/lib/format";
import { useUnread } from "@/lib/live";

/* ── layout ─────────────────────────────────────────────────────────── */

export function Page({ children, className = "", bottom = "nav" }: { children: React.ReactNode; className?: string; bottom?: "nav" | "bar" | "none" }) {
  const pad = bottom === "nav" ? "pb-32" : bottom === "bar" ? "pb-60" : "pb-10";
  return <div className={`flex flex-col gap-4 px-4 pt-2 sm:px-6 ${pad} ${className}`}>{children}</div>;
}

const ROUND = "flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-ink active:bg-brand-light";

/** The top of each main tab: the big title and the bell. */
export function TopBar({ title }: { title: string }) {
  const unread = useUnread();
  return (
    <header className="flex items-center justify-between gap-3 px-4 pb-3 pt-5 sm:px-6">
      <h1 className="min-w-0 break-words text-[38px] font-extrabold leading-none tracking-[-0.05em] max-[359px]:text-[33px]">{title}</h1>
      <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} className={`relative ${ROUND}`}>
        <Bell size={22} />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-[14px] font-extrabold">{unread > 9 ? "9+" : unread}</span>}
      </Link>
    </header>
  );
}

/** The top of every other screen: back, and what this is. */
export function BackBar({ title, href, badge, right }: { title: string; kicker?: string; href?: string; badge?: React.ReactNode; right?: React.ReactNode }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 bg-white px-4 py-3 sm:px-6">
      <button type="button" onClick={() => (href ? router.push(href) : router.back())} aria-label="Back" className={ROUND}><ArrowLeft size={22} /></button>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="min-w-0 break-words text-[24px] font-extrabold leading-tight tracking-[-0.035em]">{title}</h1>
        {badge}
      </div>
      {right}
    </header>
  );
}

/** A bar that sits at the bottom of the screen, above the phone's home bar. */
export function BottomBar({ children }: { children: React.ReactNode }) {
  return <div className="pb-safe fixed bottom-0 left-1/2 z-40 w-full max-w-[560px] -translate-x-1/2 border-t-2 border-line-soft bg-white px-4 pt-3 sm:px-6">{children}</div>;
}

/* ── surfaces ───────────────────────────────────────────────────────── */

export function Card({ children, className = "", onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return <div onClick={onClick} className={`rounded-[24px] border-2 border-line p-[18px] ${className}`}>{children}</div>;
}

/** The words above a group. */
export function Label({ children, right, className = "" }: { children: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-wrap items-baseline justify-between gap-x-3 ${className}`}>
      <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.03em]">{children}</h2>
      {right}
    </div>
  );
}

type Tone = "brand" | "accent" | "danger" | "muted";
const PILL: Record<Tone, string> = {
  brand: "bg-brand-light text-brand",
  accent: "bg-accent-soft text-ink",
  danger: "bg-danger-light text-danger",
  muted: "bg-surface-sunken text-ink-soft",
};
export function Pill({ tone = "muted", children, className = "" }: { tone?: Tone; dot?: boolean; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-extrabold leading-tight ${PILL[tone]} ${className}`}>{children}</span>;
}

export function StatusPill({ style }: { style: { label: string; tone: Tone }; dot?: boolean }) {
  return <Pill tone={style.tone}>{style.label}</Pill>;
}

export function Avatar({ name, size = 52, className = "" }: { name: string | null | undefined; size?: number; className?: string; dark?: boolean }) {
  return <div aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-brand font-extrabold text-white ${className}`} style={{ width: size, height: size, fontSize: Math.max(16, size * 0.34) }}>{initials(name)}</div>;
}

export function IconBubble({ icon: Icon, tone = "brand", size = 48 }: { icon: React.ElementType; tone?: Tone; size?: number }) {
  return <div className={`flex shrink-0 items-center justify-center rounded-full ${PILL[tone]}`} style={{ width: size, height: size }}><Icon size={size * 0.45} /></div>;
}

export function Progress({ value }: { value: number; tone?: string }) {
  return <div className="h-2 w-full overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-brand-bright" style={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} /></div>;
}

/* ── buttons ────────────────────────────────────────────────────────── */

type Variant = "primary" | "secondary" | "danger" | "danger-soft" | "accent" | "ghost" | "outline" | "white";
const BTN: Record<Variant, string> = {
  primary: "bg-brand text-white active:bg-brand-deep",
  secondary: "bg-surface-sunken text-ink active:bg-brand-light",
  danger: "bg-danger text-white",
  "danger-soft": "bg-danger-light text-danger active:bg-danger-soft",
  accent: "bg-accent text-ink active:bg-[#FFA348]",
  ghost: "bg-transparent text-ink-soft",
  outline: "border-2 border-line bg-white text-ink active:border-brand",
  white: "bg-white text-ink active:bg-surface-sunken",
};
const SIZE = { lg: "min-h-[60px] px-6 text-[18px]", md: "min-h-[54px] px-5 text-[17px]", sm: "min-h-[48px] px-4 text-[16px]" };

export function Button({
  children, onClick, href, variant = "primary", size = "lg", loading, disabled, icon: Icon, iconRight: IconRight, className = "", type = "button", external,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  variant?: Variant;
  size?: "lg" | "md" | "sm";
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ElementType;
  iconRight?: React.ElementType;
  className?: string;
  type?: "button" | "submit";
  external?: boolean;
}) {
  const off = disabled && !loading;
  const cls = `inline-flex min-w-0 items-center justify-center gap-2.5 rounded-full py-2 text-center font-extrabold leading-tight ${SIZE[size]} ${off ? "bg-[#E4E8E6] text-ink-muted" : BTN[variant]} ${off || loading ? "pointer-events-none" : ""} ${className}`;
  const inner = loading ? "One moment…" : (
    <>
      {Icon && <Icon size={20} className="shrink-0" />}
      <span className="min-w-0">{children}</span>
      {IconRight && <IconRight size={20} className="shrink-0" />}
    </>
  );
  if (href && !off) {
    if (external || /^(tel:|https?:)/.test(href)) return <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>{inner}</a>;
    return <Link href={href} className={cls}>{inner}</Link>;
  }
  return <button type={type} onClick={onClick} disabled={disabled || loading} className={cls}>{inner}</button>;
}

/** A quiet second choice under the main button. */
export const TextButton = ({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) => (
  <button type="button" onClick={onClick} className={`min-h-[48px] w-full px-2 text-[17px] font-bold leading-tight underline underline-offset-4 ${danger ? "text-danger" : "text-ink"}`}>{children}</button>
);

/** Call and Map: the two buttons every customer and shop has. */
export function CallNav({ phone, place, callLabel = "Call", navLabel = "Map", size = "md", variant = "secondary" }: { phone?: string | null; place?: (string | null | undefined)[]; callLabel?: string; navLabel?: string; primary?: "call" | "nav"; size?: "md" | "sm"; variant?: Variant }) {
  const map = place ? mapsHref(...place) : undefined;
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Button href={telHref(phone)} size={size} variant={variant} icon={Phone} disabled={!telHref(phone)}>{telHref(phone) ? callLabel : "No phone"}</Button>
      <Button href={map} size={size} variant={variant} icon={Navigation} disabled={!map}>{map ? navLabel : "No address"}</Button>
    </div>
  );
}

/* ── forms ──────────────────────────────────────────────────────────── */

export const INPUT = "w-full rounded-[18px] bg-surface-sunken px-[18px] py-4 text-[17px] font-semibold text-ink outline-none placeholder:font-medium placeholder:text-ink-faint focus:ring-2 focus:ring-brand";

const Tick = ({ on }: { on: boolean }) => (
  <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] ${on ? "bg-brand text-white" : "border-2 border-[#A9B3AE] bg-white"}`}>{on && <Check size={20} strokeWidth={3.2} />}</span>
);

/** A big box to tick: "I have $19.00 in my hand". */
export function CheckRow({ checked, onChange, title, sub, children, disabled }: { checked: boolean; onChange: (v: boolean) => void; title: React.ReactNode; sub?: React.ReactNode; tone?: string; children?: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-[20px] border-2 p-3.5 text-left ${checked ? "border-brand bg-brand-light" : "border-line bg-white"} disabled:opacity-60`}>
      <Tick on={checked} />
      {children}
      <span className="min-w-0 flex-1">
        <span className="block break-words text-[17px] font-extrabold leading-snug">{title}</span>
        {sub && <span className="mt-0.5 block break-words text-[15px] leading-snug text-ink-muted">{sub}</span>}
      </span>
    </button>
  );
}

/** One choice in a list of reasons. */
export function ChoiceRow({ selected, onClick, title, sub }: { selected: boolean; onClick: () => void; icon?: React.ElementType; title: string; sub?: string; tag?: React.ReactNode; tone?: string }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onClick} className={`flex min-h-[64px] w-full items-center gap-3.5 rounded-[20px] border-2 px-4 py-3 text-left ${selected ? "border-brand bg-brand-light" : "border-line bg-white"}`}>
      <span className="min-w-0 flex-1"><span className="block text-[17px] font-extrabold leading-snug">{title}</span>{sub && <span className="block text-[15px] leading-snug text-ink-muted">{sub}</span>}</span>
      <span aria-hidden="true" className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${selected ? "bg-brand text-white" : "border-2 border-[#A9B3AE]"}`}>{selected && <Check size={17} strokeWidth={3.4} />}</span>
    </button>
  );
}

/** Two to four choices beside each other: "To do / Done". */
export function Tabs<T extends string>({ label, all, value, onChange }: { label: string; all: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {all.map((c) => (
        <button key={c.id} type="button" aria-pressed={value === c.id} onClick={() => onChange(c.id)} className={`min-h-[48px] rounded-full border-2 px-[18px] text-[16px] font-bold ${value === c.id ? "border-brand bg-brand-light" : "border-line"}`}>{c.label}</button>
      ))}
    </div>
  );
}

/* ── states ─────────────────────────────────────────────────────────── */

export function FullLoader({ label = "One moment…" }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-light border-t-brand" />
      <p className="text-[17px] font-bold">{label}</p>
    </div>
  );
}

export function Skeleton({ rows = 3, height = 150 }: { rows?: number; height?: number }) {
  return <div aria-label="Loading" className="flex flex-col gap-4">{Array.from({ length: rows }, (_, i) => <div key={i} className="animate-pulse rounded-[24px] bg-surface-sunken motion-reduce:animate-none" style={{ height }} />)}</div>;
}

function Message({ title, text, children, alert }: { title: string; text: string; children?: React.ReactNode; alert?: boolean }) {
  return (
    <div role={alert ? "alert" : undefined} className="rounded-[28px] bg-surface-sunken px-5 py-12 text-center">
      <p className="text-balance text-[27px] font-extrabold leading-[1.1] tracking-[-0.04em]">{title}</p>
      <p className="mx-auto mt-2.5 max-w-[340px] text-[17px] leading-relaxed text-ink-muted">{text}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export const ErrorState = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <Message alert title="This didn't load" text={message}>{onRetry && <Button onClick={onRetry}>Try again</Button>}</Message>
);

export const EmptyState = ({ title, text, action }: { icon?: React.ElementType; title: string; text: string; action?: React.ReactNode; tone?: string }) => <Message title={title} text={text}>{action}</Message>;

/* ── overlays ───────────────────────────────────────────────────────── */

/** A window that slides up from the bottom. */
export function Sheet({ open, onClose, title, subtitle, children, footer }: { open: boolean; onClose: () => void; title: string; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    box.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      before?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#09180F]/55" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="animate-sheet flex max-h-[92svh] w-full max-w-[560px] flex-col rounded-t-[28px] bg-white outline-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3 px-4 pb-4 pt-5 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-[27px] font-extrabold leading-[1.1] tracking-[-0.04em]">{title}</h2>
            {subtitle && <div className="mt-1.5 text-[16px] leading-snug text-ink-muted">{subtitle}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={ROUND}><X size={21} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">{children}</div>
        {footer && <div className="pb-safe border-t-2 border-line-soft px-4 pt-3 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/** A short message at the top of the screen. */
export function useToast() {
  const [toast, setToast] = useState<{ message: string; tone: "brand" | "danger" } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const show = useCallback((message: string, tone: "brand" | "danger" = "brand") => setToast({ message, tone }), []);
  return {
    show,
    node: toast && (
      <div role="status" className="pointer-events-none fixed left-1/2 top-3 z-[60] w-full max-w-[560px] -translate-x-1/2 px-4">
        <div className={`rounded-[18px] px-[18px] py-4 text-[17px] font-bold leading-snug text-white ${toast.tone === "danger" ? "bg-danger" : "bg-brand"}`}>{toast.message}</div>
      </div>
    ),
  };
}

export function InlineError({ message }: { message: string | null }) {
  return message ? <div role="alert" className="break-words rounded-[18px] bg-danger-light px-[18px] py-3.5 text-[16px] font-bold leading-snug text-danger">{message}</div> : null;
}

/** One line of a summary: words left, amount right. */
export const Row = ({ label, value, strong }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean }) => (
  <div className={`flex items-start justify-between gap-4 text-[17px] leading-snug ${strong ? "font-extrabold" : ""}`}><span className={`min-w-0 break-words ${strong ? "" : "text-ink-muted"}`}>{label}</span><span className="shrink-0 text-right font-extrabold tabular-nums">{value}</span></div>
);
