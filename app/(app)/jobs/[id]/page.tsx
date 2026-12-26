// app/(app)/jobs/[id]/page.tsx — one trip. The screen changes with the trip:
//   ASSIGNED     collect every shop's bag, then go
//   ON_THE_WAY   the customer, the cash, "I am at the customer"
//   FAILED       try again, or take it back to the shops
//   no more tries, or refused → take it back (to the shops, or the Bakhaar store)
//   DELIVERED / RETURNED → what happened
"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Phone } from "lucide-react";
import { errorText, useAsync } from "@/lib/driver";
import { collectStop, failJob, getJob, jobStyle, reasonLabel, returnJob, startJob, uncollectStop, JOB_FAILURE_REASONS, type JobDetail, type JobStop } from "@/lib/jobs";
import { useLiveRefresh } from "@/lib/live";
import { dateTime, longDateTime, money, telHref, timeOf } from "@/lib/format";
import { useOffice } from "@/lib/office";
import { BackBar, BottomBar, Button, CallNav, Card, CheckRow, ChoiceRow, ErrorState, FullLoader, INPUT, InlineError, Label, Page, Pill, Row, Sheet, StatusPill, TextButton, useToast } from "@/components/ui";
import { ItemThumb, itemsLine, placeOf, Steps, stopCash, stopFeeDue } from "@/components/trip";

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  const { data: job, error, reload, refresh } = useAsync(() => getJob(id), [id]);
  useLiveRefresh(refresh);
  const [returning, setReturning] = useState(false);
  const toast = useToast();

  if (error && !job) return <><BackBar title="Trip" href="/jobs" /><Page bottom="none"><ErrorState message={error} onRetry={reload} /></Page></>;
  if (!job) return <FullLoader label="Opening the trip…" />;

  const back = job.status === "CANCELLED" || (job.status === "FAILED" && (job.mustReturn || returning));
  const p: ViewProps = { job, onChange: refresh, toast: toast.show };
  return (
    <>
      {toast.node}
      <BackBar title={job.jobNumber} href="/jobs" badge={<StatusPill style={jobStyle(job.status)} />} />
      {job.status === "ASSIGNED" ? <CollectView {...p} />
        : job.status === "ON_THE_WAY" ? <OnTheWayView {...p} />
        : back ? (job.door ? <StoreView job={job} /> : <ShopReturnView {...p} onCancel={job.status === "FAILED" && !job.mustReturn ? () => setReturning(false) : undefined} />)
        : job.status === "FAILED" ? <FailedView {...p} onReturn={() => setReturning(true)} />
        : <DoneView job={job} />}
    </>
  );
}

type ViewProps = { job: JobDetail; onChange: () => void; toast: (m: string, t?: "brand" | "danger") => void };

const shopWord = (n: number) => `${n} shop${n === 1 ? "" : "s"}`;

/** One press at a time: busy, the error, and what to say after. */
function useAction({ onChange, toast }: ViewProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function act(key: string, fn: () => Promise<unknown>, say?: string) {
    setBusy(key);
    setErr(null);
    try {
      await fn();
      if (say) toast(say);
      onChange();
      return true;
    } catch (e) {
      setErr(errorText(e));
      onChange(); // it may have gone through although the answer got lost
      return false;
    } finally {
      setBusy(null);
    }
  }
  return { busy, err, setErr, act };
}

const Big = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <h2 className={`text-balance break-words text-[34px] font-extrabold leading-[1.03] tracking-[-0.045em] max-[359px]:text-[29px] ${className}`}>{children}</h2>;

function Customer({ job, title }: { job: JobDetail; title?: string }) {
  const c = job.customer;
  const city = job.destinationCity;
  return (
    <section>
      {title && <Label className="mb-3">{title}</Label>}
      <div className="rounded-[24px] bg-surface-sunken p-[18px]">
        <p className="break-words text-[24px] font-extrabold leading-tight tracking-[-0.035em]">{c.name}</p>
        <p className="mt-1.5 select-text break-words text-[18px] leading-snug">{placeOf(c, city) || "No address. Call the customer."}</p>
        {c.landmark && <p className="mt-1 break-words text-[17px] font-bold leading-snug">Near {c.landmark.replace(/^near\s+/i, "")}</p>}
        {c.notes && <p className="mt-3 break-words rounded-[16px] bg-accent-soft px-4 py-3 text-[17px] font-bold leading-snug">{c.notes}</p>}
        <div className="mt-4"><CallNav phone={c.phone} place={[c.address, c.area || c.district, c.landmark, city]} variant="white" /></div>
      </div>
    </section>
  );
}

/* ── 1. collect ─────────────────────────────────────────────────────── */

function CollectView(p: ViewProps) {
  const { job } = p;
  const { busy, err, act } = useAction(p);
  // Every item in the bag is ticked before it is taken, so a missing item can be traced.
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const stops = job.stops.filter((s) => s.status !== "MOVED");
  const left = stops.filter((s) => s.status !== "COLLECTED");
  const next = left.find((s) => s.status !== "WAITING")?.id;

  return (
    <>
      <Page bottom="bar">
        <Steps now={0} />
        <Big className="mt-3">{left.length > 0 ? `Collect from ${shopWord(left.length)}` : "You have everything"}</Big>
        <InlineError message={err} />
        {stops.map((s) => {
          const toTick = s.items.filter((it) => !checks[it.id]).length;
          const done = s.status === "COLLECTED";
          const closed = s.status === "WAITING";
          return (
            <section key={s.id} className={`rounded-[28px] p-[18px] ${done ? "bg-brand-light" : s.id === next ? "bg-accent-light" : "border-2 border-line"}`}>
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <h3 className="min-w-0 break-words text-[25px] font-extrabold leading-tight tracking-[-0.035em]">{s.shop.name}</h3>
                {done && <Pill className="!bg-white">In your bag</Pill>}
                {closed && <Pill>Not ready</Pill>}
              </div>
              <p className="mt-0.5 break-words text-[17px] leading-snug text-ink-soft">{s.shop.location ?? "No address, call the shop"}</p>
              {done ? (
                <>
                  <p className="mt-2 break-words text-[17px] font-bold leading-snug">{itemsLine(s)}</p>
                  <button type="button" disabled={busy !== null} onClick={() => { setChecks((c) => ({ ...c, ...Object.fromEntries(s.items.map((it) => [it.id, false])) })); void act(s.id, () => uncollectStop(job.id, s.id)); }} className="mt-1 min-h-[48px] text-[16px] font-bold underline underline-offset-4">I don&apos;t have it</button>
                </>
              ) : (
                <>
                  <div className="mt-4"><CallNav phone={s.shop.phone} place={[s.shop.name, s.shop.location]} variant={s.id === next ? "white" : "secondary"} size="sm" /></div>
                  {closed ? <p className="mt-4 text-[17px] leading-snug text-ink-soft">The shop is still packing. This screen changes when it is ready.</p> : (
                    <>
                      <p className="mb-2.5 mt-5 text-[17px] font-bold leading-snug">Tick what is in the bag</p>
                      <div className="space-y-2.5">
                        {s.items.map((it) => (
                          <CheckRow key={it.id} checked={!!checks[it.id]} onChange={(v) => setChecks((c) => ({ ...c, [it.id]: v }))} title={`${it.quantity} × ${it.productName}`} sub={it.variantLabel}><span className="shrink-0 max-[359px]:hidden"><ItemThumb item={it} /></span></CheckRow>
                        ))}
                      </div>
                      <Button onClick={() => act(s.id, () => collectStop(job.id, s.id, true))} loading={busy === s.id} disabled={toTick > 0 || busy !== null} className="mt-4 w-full">{toTick > 0 ? `Tick ${toTick} more` : "I have this bag"}</Button>
                    </>
                  )}
                </>
              )}
            </section>
          );
        })}
        <div className="mt-3"><Customer job={job} title="Then bring it to" /></div>
      </Page>
      {left.length === 0 && (
        <BottomBar><Button onClick={() => act("start", () => startJob(job.id), "The customer knows you are coming")} loading={busy === "start"} iconRight={ArrowRight} className="w-full">Go to the customer</Button></BottomBar>
      )}
    </>
  );
}

/* ── 2. on the way ──────────────────────────────────────────────────── */

function CashBox({ job }: { job: JobDetail }) {
  const cash = job.money.amountToCollect;
  if (cash <= 0) return <div className="rounded-[28px] bg-brand-light p-5"><Big>Take no money</Big><p className="mt-1.5 text-[17px] leading-snug">Everything is paid by Zaad or eDahab.</p></div>;
  const fee = job.stops.filter((s) => s.status === "COLLECTED").reduce((t, s) => t + (stopCash(s) ? stopFeeDue(s) : 0), 0);
  return (
    <div className="rounded-[28px] bg-accent-soft p-5">
      <p className="text-[18px] font-bold">Take in cash</p>
      <p className="mt-1 text-[58px] font-extrabold leading-none tracking-[-0.055em] max-[359px]:text-[48px]">{money(cash)}</p>
      <p className="mt-3 text-[17px] leading-snug">{job.money.deliveryPaid ? <>Only the products. The {money(job.money.deliveryPrepaid ?? 0)} for delivery is paid: <b className="font-extrabold">don&apos;t take it again.</b></> : fee > 0 ? <>Products {money(Math.max(0, cash - fee))}, delivery {money(fee)}</> : "For the products"}</p>
    </div>
  );
}

const Bag = ({ job }: { job: JobDetail }) => (
  <section className="mt-3">
    <Label className="mb-3">In your bag</Label>
    <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">
      {job.stops.filter((s) => s.status === "COLLECTED").map((s) => <li key={s.id} className="py-3.5"><b className="block break-words text-[18px] font-extrabold leading-snug">{s.shop.name}</b><span className="block break-words text-[16px] leading-snug text-ink-muted">{itemsLine(s)}</span></li>)}
    </ul>
  </section>
);

function OnTheWayView(p: ViewProps) {
  const { job } = p;
  const [open, setOpen] = useState(false);
  return (
    <>
      <Page bottom="bar">
        <Steps now={1} />
        <div className="mt-3"><Customer job={job} /></div>
        <CashBox job={job} />
        <Bag job={job} />
      </Page>
      <BottomBar>
        <Button href={`/jobs/${job.id}/handover`} iconRight={ArrowRight} className="w-full">I am with the customer</Button>
        <TextButton onClick={() => setOpen(true)}>I can&apos;t deliver it</TextButton>
      </BottomBar>
      <FailSheet {...p} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function FailSheet({ open, onClose, ...p }: ViewProps & { open: boolean; onClose: () => void }) {
  const { job } = p;
  const { busy, err, setErr, act } = useAction(p);
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const max = job.proofRules?.maxAttempts ?? 2;
  const last = Math.max(1, job.attemptCount) >= max;

  async function send() {
    if (reason === "other" && !notes.trim()) return setErr("Write a few words for the office.");
    if (await act("fail", () => failJob(job.id, { reason, notes: notes.trim() || undefined }), "The office knows")) onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="What happened?" subtitle="Does the customer refuse something? Go back and press “I am with the customer”." footer={<><InlineError message={err} /><Button onClick={send} loading={!!busy} disabled={!reason} className="mt-2 w-full">Tell the office</Button></>}>
      <div role="radiogroup" aria-label="What happened" className="space-y-2.5">{JOB_FAILURE_REASONS.map((r) => <ChoiceRow key={r.value} selected={reason === r.value} onClick={() => { setReason(r.value); setErr(null); }} title={r.label} sub={r.hint} />)}</div>
      <label className="mb-2 mt-5 block text-[16px] font-bold" htmlFor="fail-note">Words for the office{reason === "other" ? "" : ", if you want"}</label>
      <textarea id="fail-note" rows={3} maxLength={500} className={`${INPUT} resize-none`} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <p className={`mt-4 rounded-[18px] px-[18px] py-3.5 text-[16px] font-bold leading-snug ${last ? "bg-danger-light text-danger" : "bg-surface-sunken"}`}>{last ? "This was the last try. After this you take everything back to the shops." : "Keep everything with you. You can try again later."}</p>
    </Sheet>
  );
}

/* ── 3. not delivered, can try again ────────────────────────────────── */

function FailedView({ onReturn, ...p }: ViewProps & { onReturn: () => void }) {
  const { job } = p;
  const { busy, err, act } = useAction(p);
  return (
    <>
      <Page bottom="bar">
        <div className="rounded-[28px] bg-danger-light p-5">
          <Big>{reasonLabel(job.lastFailureReason) || "Not delivered"}</Big>
          <p className="mt-2 text-[17px] leading-snug">Try {job.attemptCount} of {job.proofRules?.maxAttempts ?? 2}, at {timeOf(job.timestamps.failedAt)}. Everything is still with you.</p>
        </div>
        <div className="rounded-[28px] bg-accent-light p-5">
          {job.retryAt ? <><p className="text-[17px] font-bold">New time from the office</p><Big className="mt-1">{longDateTime(job.retryAt)}</Big><p className="mt-2 text-[17px] leading-snug">Keep the bags safe until then.</p></> : <p className="text-[18px] font-bold leading-snug">Call the customer again. Are they ready? Press Try again. The office can also give a new time here.</p>}
        </div>
        <Customer job={job} />
        <Bag job={job} />
        <InlineError message={err} />
      </Page>
      <BottomBar>
        <Button onClick={() => act("retry", () => startJob(job.id), "The customer knows you are coming")} loading={!!busy} className="w-full">Try again now</Button>
        <TextButton onClick={onReturn}>Take it back to the shops</TextButton>
      </BottomBar>
    </>
  );
}

/* ── 4. everything goes back ────────────────────────────────────────── */

/** Refused on the door screen: the items go to the Bakhaar store. */
function StoreView({ job }: { job: JobDetail }) {
  const left = job.door?.goodsWithDriver ?? 0;
  const pay = job.door?.payWaiting ?? 0;
  return (
    <>
      <Page bottom="bar">
        <div className={`rounded-[28px] p-5 ${left > 0 ? "bg-accent-soft" : "bg-brand-light"}`}>
          <Big>{left > 0 ? "Take the refused items to the Bakhaar store" : "The store has everything"}</Big>
          <p className="mt-2.5 text-[17px] leading-snug">{left > 0 ? `Not to the shops. The store checks each item and writes it down.${pay > 0 ? ` Then you get your ${money(pay)}.` : ""}` : "Nothing of this trip is with you."}</p>
        </div>
      </Page>
      <BottomBar><Button href="/store" className="w-full">See the items</Button></BottomBar>
    </>
  );
}

function ShopReturnView({ onCancel, ...p }: ViewProps & { onCancel?: () => void }) {
  const { job } = p;
  const { busy, err, act } = useAction(p);
  const office = useOffice();
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const stops = job.stops.filter((s) => s.status !== "MOVED" && s.status !== "DELIVERED");
  const left = stops.filter((s) => !ticked[s.id]).length;
  return (
    <>
      <Page bottom="bar">
        <div className="rounded-[28px] bg-danger-light p-5">
          <Big>Take everything back to the shops</Big>
          <p className="mt-2.5 text-[17px] leading-snug">{job.mustReturn ? "There are no more tries for this trip. " : ""}Give each bag to the shop by hand, and let them look inside.{job.refusal?.feeCollected ? ` You took ${money(job.refusal.feeCollected)} for delivery: hand it in with your cash.` : ""}</p>
        </div>
        {stops.map((s) => (
          <Card key={s.id}>
            <h3 className="break-words text-[24px] font-extrabold leading-tight tracking-[-0.035em]">{s.shop.name}</h3>
            <p className="mt-0.5 break-words text-[17px] leading-snug text-ink-soft">{s.shop.location ?? "No address, call the shop"}</p>
            <p className="mt-2 break-words text-[16px] leading-snug text-ink-muted">{itemsLine(s)}</p>
            <div className="mt-4"><CallNav phone={s.shop.phone} place={[s.shop.name, s.shop.location]} size="sm" /></div>
            <div className="mt-3"><CheckRow checked={!!ticked[s.id]} onChange={(v) => setTicked((t) => ({ ...t, [s.id]: v }))} title="This shop has its bag" /></div>
          </Card>
        ))}
        <InlineError message={err} />
      </Page>
      <BottomBar>
        <Button onClick={() => act("back", () => returnJob(job.id, { notes: `Returned to ${stops.map((s) => s.shop.name).join(", ")}` }), "Written down. Thank you.")} loading={!!busy} disabled={left > 0} className="w-full">{left > 0 ? `Tick ${shopWord(left)}${left === stops.length ? "" : " more"}` : "I gave everything back"}</Button>
        {onCancel ? <TextButton onClick={onCancel}>No, I try again</TextButton> : office.phone ? <Button href={telHref(office.phone)} variant="ghost" size="sm" icon={Phone} className="w-full">Call the office</Button> : null}
      </BottomBar>
    </>
  );
}

/* ── 5. finished ────────────────────────────────────────────────────── */

const STOP_WORD: Record<string, string> = { DELIVERED: "Taken", REFUSED: "Refused" };

function DoneView({ job }: { job: JobDetail }) {
  const at = job.timestamps.deliveredAt ?? job.timestamps.returnedAt ?? job.timestamps.cancelledAt;
  const toStore = job.door?.goodsWithDriver ?? 0;
  return (
    <Page bottom="none">
      <div className={`rounded-[28px] p-5 ${job.status === "DELIVERED" ? "bg-brand-light" : "bg-surface-sunken"}`}>
        <Big>{job.status === "DELIVERED" ? "Delivered" : "It went back"}</Big>
        <p className="mt-1.5 break-words text-[17px] leading-snug">{job.customer.name}, {dateTime(at)}</p>
        <div className="mt-5 space-y-2">
          {(job.driverPay ?? 0) > 0 ? <Row label="You earned" value={`+${money(job.driverPay)}`} strong /> : (job.door?.payWaiting ?? 0) > 0 ? <Row label="You get, when the store has the items" value={`+${money(job.door!.payWaiting)}`} strong /> : <Row label="You earned" value="$0.00" strong />}
          {!!job.refusal?.feeCollected && <Row label="Delivery money you took" value={money(job.refusal.feeCollected)} />}
        </div>
      </div>
      {toStore > 0 && <div className="rounded-[24px] bg-accent-soft p-[18px]"><p className="text-[18px] font-extrabold leading-snug">{toStore} refused item{toStore === 1 ? " is" : "s are"} still with you</p><Button href="/store" variant="white" size="md" className="mt-3 w-full">Take to the Bakhaar store</Button></div>}
      <section className="mt-3">
        <Label className="mb-3">Shops</Label>
        <ul className="divide-y-2 divide-line-soft border-y-2 border-line-soft">
          {job.stops.filter((s) => s.status !== "MOVED").map((s: JobStop) => (
            <li key={s.id} className="flex items-start justify-between gap-3 py-3.5"><span className="min-w-0"><b className="block break-words text-[18px] font-extrabold leading-snug">{s.shop.name}</b><span className="block break-words text-[16px] leading-snug text-ink-muted">{itemsLine(s)}</span></span><Pill tone={s.status === "DELIVERED" ? "brand" : s.status === "REFUSED" ? "danger" : "muted"} className="shrink-0">{STOP_WORD[s.status] ?? "Went back"}</Pill></li>
          ))}
        </ul>
      </section>
      {job.history.length > 0 && (
        <details className="rounded-[24px] bg-surface-sunken px-[18px] py-1">
          <summary className="flex min-h-[56px] cursor-pointer items-center text-[18px] font-extrabold">Everything that happened</summary>
          <ol className="space-y-3 pb-4">{job.history.map((h) => <li key={h.id} className="text-[16px] leading-snug"><b className="font-bold">{h.toLabel}</b><span className="block text-ink-muted">{dateTime(h.at)}{h.byName ? `, ${h.byName}` : ""}</span>{h.notes && <span className="block break-words">{h.notes}</span>}</li>)}</ol>
        </details>
      )}
      <Button href="/jobs" variant="secondary" className="w-full">My trips</Button>
    </Page>
  );
}
