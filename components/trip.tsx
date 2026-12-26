// components/trip.tsx — pieces shared by the trip screens.
"use client";

import { Package } from "lucide-react";
import { fileUrl, type Job, type JobItem, type JobStop } from "@/lib/jobs";

/** Three lines: collect, bring, done. */
export function Steps({ now, labels = ["Collect", "Bring", "Done"] }: { now: number; labels?: string[] }) {
  return (
    <ol className="grid grid-flow-col gap-2">
      {labels.map((l, i) => (
        <li key={l} aria-current={i === now ? "step" : undefined} className="min-w-0">
          <span aria-hidden="true" className={`block h-2 rounded-full ${i < now ? "bg-brand-bright" : i === now ? "bg-accent" : "bg-line"}`} />
          <span className={`mt-2 block text-[15px] leading-tight ${i === now ? "font-extrabold" : "font-bold text-ink-muted"}`}>{l}</span>
        </li>
      ))}
    </ol>
  );
}

export function ItemThumb({ item, size = 64 }: { item: Pick<JobItem, "imageUrl" | "productName">; size?: number }) {
  const src = fileUrl(item.imageUrl);
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-surface-sunken text-ink-faint" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <Package size={size * 0.4} />}
    </span>
  );
}

/** "2 items: Power bank, Fast cable" */
export function itemsLine(stop: JobStop) {
  const names = stop.items.map((i) => (i.quantity > 1 ? `${i.quantity} × ${i.productName}` : i.productName));
  return names.length ? names.join(", ") : `${stop.itemCount} item${stop.itemCount === 1 ? "" : "s"}`;
}

/** Where the customer is, in one line. */
export const placeOf = (c: Pick<Job["customer"], "address" | "area">, city?: string | null) => [c.address, c.area && !c.address?.includes(c.area) ? c.area : null, city && !c.address?.includes(city) ? city : null].filter(Boolean).join(", ");

/** The cash this shop's part adds at the door (0 when paid online; without a delivery fee paid in advance). */
export const stopCash = (s: JobStop) => (s.money.isCod && !s.money.isPaid ? s.money.cash ?? s.money.total : 0);
/** The delivery fee the customer still owes for this shop's part (cash orders only, not paid in advance). */
export const stopFeeDue = (s: JobStop) => (s.money.isCod && !s.money.isPaid && !s.money.deliveryPaid ? s.money.deliveryFee : 0);
