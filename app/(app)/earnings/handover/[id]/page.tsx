// app/(app)/earnings/handover/[id]/page.tsx — the receipt for cash given to the office.
"use client";

import { useParams } from "next/navigation";
import { useAsync } from "@/lib/driver";
import { getHandover } from "@/lib/pickups";
import { cash, longDateTime, money } from "@/lib/format";
import { T } from "@/lib/lang";
import { Amount, Back, Kicker, Problem, Say, Screen, Wait } from "@/components/kit";

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const { data: h, error, reload } = useAsync(() => getHandover(id), [id]);
  if (error && !h) return <Problem text={error} again={reload} />;
  if (!h) return <Wait />;
  const row = (a: string, b: string) => <p className="flex items-start justify-between gap-4 border-b-2 border-ink/10 py-4 text-[19px] leading-snug"><span>{a}</span><b className="min-w-0 break-words text-right font-extrabold">{b}</b></p>;
  return (
    <Screen tone="mint" top={<Back href="/earnings">{T("Receipt")} {h.id.slice(0, 8).toUpperCase()}</Back>}>
      <Kicker className="mt-10">{T("The office took your cash")}</Kicker>
      <Amount>{cash(h.amount)}</Amount>
      <Say className="font-bold">{longDateTime(h.at)}</Say>
      <div className="mt-7 short:mt-3">
        {row(T("Taken by"), h.receivedBy ?? T("The office"))}
        {row(T("You held before"), money(h.heldBefore))}
        {row(T("Left after this"), money(h.heldAfter))}
        {h.holdingNow !== null && row(T("You hold now"), money(h.holdingNow))}
      </div>
      {h.note && <Say>{h.note}</Say>}
    </Screen>
  );
}
