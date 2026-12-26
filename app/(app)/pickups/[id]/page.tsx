// app/(app)/pickups/[id]/page.tsx — one return: 1 the customer, 2 the shop.
"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { Check } from "lucide-react";
import { errorText, useAsync } from "@/lib/driver";
import { getPickup, handedToShop, pickedUp, pickupFailed, PICKUP_FAIL_REASONS, type PickupDetail } from "@/lib/pickups";
import { useLiveRefresh } from "@/lib/live";
import { dateTime, money } from "@/lib/format";
import { BackBar, BottomBar, Button, CallNav, CheckRow, ChoiceRow, ErrorState, FullLoader, InlineError, Label, Page, Row, Sheet, TextButton, useToast } from "@/components/ui";
import { ItemThumb, placeOf, Steps } from "@/components/trip";

export default function PickupPage() {
  const { id } = useParams<{ id: string }>();
  const { data: p, error, reload, refresh } = useAsync(() => getPickup(id), [id]);
  useLiveRefresh(refresh);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [failOpen, setFailOpen] = useState(false);
  const [reason, setReason] = useState("");
  const toast = useToast();

  if (error && !p) return <><BackBar title="Return" href="/pickups" /><Page bottom="none"><ErrorState message={error} onRetry={reload} /></Page></>;
  if (!p) return <FullLoader />;
  if (p.status === "DELIVERED") return <Done p={p} />;

  async function act(fn: () => Promise<unknown>, say: string) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      toast.show(say);
      setFailOpen(false);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
      refresh();
    }
  }

  const toShop = p.status === "PICKED_UP";
  const stopped = p.status === "CANCELLED";
  const c = p.customer;
  return (
    <>
      {toast.node}
      <BackBar title={p.returnNumber} href="/pickups" />
      <Page bottom="bar">
        <Steps now={toShop ? 1 : 0} labels={["Customer", "Shop"]} />
        {stopped && <p className="rounded-[24px] bg-surface-sunken p-5 text-[18px] font-bold leading-snug">The office stopped this return. There is nothing to do.</p>}
        {p.status === "FAILED" && <p className="rounded-[24px] bg-danger-light p-5 text-[18px] font-bold leading-snug">{p.failureReason ?? "You couldn't collect it"}. Call the customer, and try again when they are ready.</p>}

        <section className="mt-3 rounded-[28px] bg-accent-light p-5">
          <p className="text-[17px] font-bold">{toShop ? "Give it to" : "Collect it from"}</p>
          <h2 className="mt-1 break-words text-[32px] font-extrabold leading-[1.05] tracking-[-0.045em]">{toShop ? p.shop.name : c.name}</h2>
          <p className="mt-2 break-words text-[18px] leading-snug">{(toShop ? p.shop.location : placeOf(c, c.city)) || "No address. Call them."}</p>
          {!toShop && c.landmark && <p className="mt-1 break-words text-[17px] font-bold leading-snug">Near {c.landmark.replace(/^near\s+/i, "")}</p>}
          <div className="mt-4"><CallNav phone={toShop ? p.shop.phone : c.phone} place={toShop ? [p.shop.name, p.shop.location] : [c.address, c.area, c.landmark, c.city]} variant="white" /></div>
        </section>

        <section className="mt-3">
          <Label className="mb-3">{toShop ? "In your bag" : "Look at it first"}</Label>
          <ul className="space-y-3">{p.items.map((it) => <li key={it.id} className="flex items-center gap-3.5"><ItemThumb item={{ imageUrl: it.imageUrl, productName: it.name }} size={76} /><span className="min-w-0"><b className="block break-words text-[19px] font-extrabold leading-tight">{it.quantity} × {it.name}</b>{it.variant && <span className="block break-words text-[16px] text-ink-muted">{it.variant}</span>}</span></li>)}</ul>
          <p className="mt-4 break-words rounded-[18px] bg-surface-sunken px-[18px] py-3.5 text-[17px] leading-snug"><b className="font-extrabold">Why: {p.reasonLabel}.</b>{p.customerNote ? ` ${p.customerNote}` : ""}</p>
        </section>
        {!toShop && !stopped && (
          <>
            <CheckRow checked={checked} onChange={setChecked} title="It is the right item, and nothing is missing" />
            <p className="text-[16px] leading-snug text-ink-muted">Something is not right? Don&apos;t take it. Call the office.</p>
          </>
        )}
        {p.payOnDone ? <Row label="You earn when the shop has it" value={`+${money(p.payOnDone)}`} /> : null}
        {!failOpen && <InlineError message={err} />}
      </Page>
      {!stopped && (
        <BottomBar>
          {toShop ? (
            <Button onClick={() => act(() => handedToShop(p.id), "Written down")} loading={busy} className="w-full">The shop has it in their hands</Button>
          ) : (
            <>
              <Button onClick={() => act(() => pickedUp(p.id), "Now take it to the shop")} loading={busy && !failOpen} disabled={!checked} className="w-full">{checked ? "I have the item" : "Tick the box first"}</Button>
              {p.status === "ASSIGNED" && <TextButton onClick={() => { setErr(null); setFailOpen(true); }}>I can&apos;t collect it</TextButton>}
            </>
          )}
        </BottomBar>
      )}
      <Sheet open={failOpen} onClose={() => setFailOpen(false)} title="What happened?" subtitle="You can try again later." footer={<><InlineError message={err} /><Button onClick={() => act(() => pickupFailed(p.id, reason), "The office knows")} loading={busy} disabled={!reason} className="mt-2 w-full">Tell the office</Button></>}>
        <div role="radiogroup" aria-label="What happened" className="space-y-2.5">{PICKUP_FAIL_REASONS.map((r) => <ChoiceRow key={r} selected={reason === r} onClick={() => setReason(r)} title={r} />)}</div>
      </Sheet>
    </>
  );
}

function Done({ p }: { p: PickupDetail }) {
  return (
    <>
      <BackBar title={p.returnNumber} href="/pickups" />
      <Page bottom="none">
        <div className="rounded-[28px] bg-brand-light p-6">
          <span aria-hidden="true" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-brand text-white"><Check size={40} strokeWidth={3} /></span>
          <h2 className="mt-5 text-balance text-[38px] font-extrabold leading-none tracking-[-0.05em]">The shop has it</h2>
          <p className="mt-2.5 break-words text-[17px] leading-snug">{p.shop.name}, {dateTime(p.timestamps.deliveredAt)}</p>
          <div className="mt-6"><Row label="You earned" value={`+${money(p.driverPay)}`} strong /></div>
        </div>
        <ul className="space-y-3">{p.items.map((it) => <li key={it.id} className="flex items-center gap-3.5"><ItemThumb item={{ imageUrl: it.imageUrl, productName: it.name }} /><b className="min-w-0 break-words text-[18px] font-extrabold leading-tight">{it.quantity} × {it.name}</b></li>)}</ul>
        <Button href="/pickups" className="w-full">My returns</Button>
      </Page>
    </>
  );
}
