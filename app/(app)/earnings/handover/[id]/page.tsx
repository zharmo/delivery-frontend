// app/(app)/earnings/handover/[id]/page.tsx — the receipt for cash given to the office.
"use client";

import { useParams } from "next/navigation";
import { useAsync } from "@/lib/driver";
import { getHandover } from "@/lib/pickups";
import { longDateTime, money } from "@/lib/format";
import { BackBar, Button, ErrorState, Page, Row, Skeleton } from "@/components/ui";

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const { data: h, error, reload } = useAsync(() => getHandover(id), [id]);
  return (
    <>
      <BackBar title="Receipt" href="/earnings" />
      <Page bottom="none">
        {error && !h ? <ErrorState message={error} onRetry={reload} /> : !h ? <Skeleton rows={2} height={220} /> : (
          <>
            <div className="rounded-[28px] bg-brand-light p-5">
              <p className="text-[18px] font-bold">The office took your cash</p>
              <p className="mt-1 text-[56px] font-extrabold leading-none tracking-[-0.055em] max-[359px]:text-[46px]">{money(h.amount)}</p>
              <p className="mt-3 text-[17px] leading-snug">{longDateTime(h.at)}</p>
            </div>
            <div className="space-y-3 rounded-[24px] border-2 border-line p-5">
              <Row label="Taken by" value={h.receivedBy ?? "The office"} />
              <Row label="Receipt number" value={h.id.slice(0, 8).toUpperCase()} />
              <Row label="You held before" value={money(h.heldBefore)} />
              <Row label="Left after this" value={money(h.heldAfter)} />
              {h.holdingNow !== null && <Row label="You hold now" value={money(h.holdingNow)} strong />}
            </div>
            {h.note && <p className="break-words rounded-[24px] bg-surface-sunken p-5 text-[17px] leading-snug">{h.note}</p>}
            <Button href="/earnings" variant="secondary" className="w-full">My money</Button>
          </>
        )}
      </Page>
    </>
  );
}
