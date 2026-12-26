// app/(app)/store/page.tsx — refused items that go to the Bakhaar store (not to
// the shop). The store staff write each one down; then the driver's pay is added.
"use client";

import { Phone } from "lucide-react";
import { useAsync } from "@/lib/driver";
import { getMyStoreItems, type StoreItem } from "@/lib/door";
import { useLiveRefresh } from "@/lib/live";
import { ago, money, telHref } from "@/lib/format";
import { useOffice } from "@/lib/office";
import { BackBar, Button, EmptyState, ErrorState, Label, Page, Pill, Skeleton } from "@/components/ui";
import { ItemThumb } from "@/components/trip";

export default function StorePage() {
  const { data, error, reload, refresh } = useAsync(getMyStoreItems, []);
  useLiveRefresh(refresh);
  const office = useOffice();
  const trips = new Map<string, StoreItem[]>();
  for (const it of data?.items ?? []) trips.set(it.jobId, [...(trips.get(it.jobId) ?? []), it]);

  return (
    <>
      <BackBar title="For the Bakhaar store" href="/dashboard" />
      <Page bottom="none">
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={3} height={150} /> : data.items.length === 0 ? <EmptyState title="Nothing to bring" text="The store has everything from your trips." /> : (
          <>
            <div className="rounded-[28px] bg-accent-soft p-5">
              <h2 className="text-balance text-[32px] font-extrabold leading-[1.04] tracking-[-0.045em]">Bring these to the store</h2>
              <p className="mt-2.5 text-[17px] leading-snug">{data.alertHours ? `Bring them within ${data.alertHours} hours. ` : ""}The store looks at each item and takes it off this list.</p>
              {data.payWaiting > 0 && <p className="mt-3 text-[18px] font-extrabold leading-snug">Then you get your {money(data.payWaiting)}.</p>}
            </div>
            {Array.from(trips.values()).map((items) => (
              <section key={items[0].jobId} className="mt-3">
                <Label className="mb-3" right={items.some((i) => i.overdue) ? <Pill tone="danger">Late</Pill> : <span className="text-[16px] text-ink-muted">{ago(items[0].createdAt)}</span>}>{items[0].jobNumber}</Label>
                <ul className="space-y-3">
                  {items.map((it) => (
                    <li key={it.id} className="flex items-center gap-3.5"><ItemThumb item={{ imageUrl: it.product.imageUrl, productName: it.product.name }} size={76} /><span className="min-w-0"><b className="block break-words text-[19px] font-extrabold leading-tight">{it.quantity} × {it.product.name}</b><span className="mt-0.5 block break-words text-[16px] leading-snug text-ink-muted">{it.product.variant ? `${it.product.variant}, ` : ""}{it.shop.name}</span><span className="block text-[16px] font-bold">{it.kind === "shop_fault" ? "Shop's mistake" : "Refused"}</span></span></li>
                  ))}
                </ul>
              </section>
            ))}
            {office.phone && <Button href={telHref(office.phone)} variant="secondary" icon={Phone} className="mt-3 w-full">Call the office</Button>}
          </>
        )}
      </Page>
    </>
  );
}
