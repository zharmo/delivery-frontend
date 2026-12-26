// app/(app)/jobs/[id]/handover/page.tsx — with the customer.
//
//   1  The customer looks at every item: taken, refused (the item is right, they
//      don't want it), or the shop's mistake (wrong, broken, missing: a photo).
//   2  The server says how much cash to take. The phone never works it out.
//   →  What to take to the Bakhaar store.
//
// What is marked stays when the phone loads the page again (opening the camera
// can do that), until the trip is finished.
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Camera, Check, Minus, Plus, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import { errorText, useAsync } from "@/lib/driver";
import { fileUrl, getJob, uploadProofPhoto, type JobDetail, type JobItem, type JobStop } from "@/lib/jobs";
import { FAULT_REASONS, REFUSED_REASONS, previewDoor, submitDoor, type DoorBody, type DoorDone, type DoorPreview } from "@/lib/door";
import { money } from "@/lib/format";
import { BackBar, BottomBar, Button, CheckRow, ErrorState, FullLoader, InlineError, Label, Page, Row, TextButton } from "@/components/ui";
import { ItemThumb, Steps } from "@/components/trip";

type Mark = { refused: number; fault: number; refusedReason: string; faultReason: string; photos: string[] };
type Remedy = "replacement" | "refund";
const EMPTY: Mark = { refused: 0, fault: 0, refusedReason: "", faultReason: "", photos: [] };

interface Draft {
  step: 1 | 2;
  marks: Record<string, Mark>;
  remedies: Record<string, Remedy>;
  photo: string | null;
}
const draftKey = (id: string) => `bakhaar_door_${id}`;
const readDraft = (id: string): Draft | null => {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(window.sessionStorage.getItem(draftKey(id)) ?? "null");
  } catch {
    return null;
  }
};

export default function DoorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: job, error, reload } = useAsync(() => getJob(id), [id]);
  const [draft, setDraft] = useState<Draft>(() => readDraft(id) ?? { step: 1, marks: {}, remedies: {}, photo: null });
  const [rules, setRules] = useState<DoorPreview["rules"] | null>(null);
  const [done, setDone] = useState<DoorDone | null>(null);

  useEffect(() => {
    try {
      if (done) window.sessionStorage.removeItem(draftKey(id));
      else window.sessionStorage.setItem(draftKey(id), JSON.stringify(draft));
    } catch {
      /* private mode */
    }
  }, [draft, done, id]);

  const stops = useMemo(() => (job?.stops ?? []).filter((s) => s.status === "COLLECTED"), [job]);

  // Is a photo needed, may single items be refused: the office decides.
  useEffect(() => {
    if (job?.status === "ON_THE_WAY" && !rules) previewDoor(job.id, { lines: [] }).then((p) => setRules(p.rules ?? null)).catch(() => undefined);
  }, [job, rules]);

  if (error && !job) return <><BackBar title="With the customer" href={`/jobs/${id}`} /><Page bottom="none"><ErrorState message={error} onRetry={reload} /></Page></>;
  if (!job) return <FullLoader />;
  if (done) return <Finished job={job} result={done} />;
  if (job.status !== "ON_THE_WAY") return <><BackBar title={job.jobNumber} href={`/jobs/${id}`} /><Page bottom="none"><p className="rounded-[28px] bg-surface-sunken p-5 text-[18px] font-bold leading-snug">Nothing to give now. This trip is: {job.statusLabel.toLowerCase()}.</p><Button href={`/jobs/${id}`}>Open the trip</Button></Page></>;

  const go = (step: 1 | 2) => {
    setDraft((d) => ({ ...d, step }));
    window.scrollTo({ top: 0 });
  };
  const body: DoorBody = {
    lines: stops.flatMap((s) => s.items.map((it) => {
      const m = draft.marks[it.id] ?? EMPTY;
      return { orderItemId: it.id, taken: it.quantity - m.refused - m.fault, refused: m.refused, fault: m.fault, refusedReason: m.refused > 0 ? m.refusedReason : undefined, faultReason: m.fault > 0 ? m.faultReason : undefined, photos: m.fault > 0 && m.faultReason !== "missing" ? m.photos : undefined };
    })),
    remedies: draft.remedies,
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center gap-4 bg-white px-4 py-3 sm:px-6">
        <button type="button" onClick={() => (draft.step === 2 ? go(1) : router.push(`/jobs/${id}`))} aria-label={draft.step === 2 ? "Back to the items" : "Back to the trip"} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-sunken"><X size={22} /></button>
        <div className="min-w-0 flex-1"><Steps now={draft.step - 1} labels={["Items", "Money"]} /></div>
      </header>
      {draft.step === 1 ? (
        <Items stops={stops} draft={draft} setDraft={setDraft} photoNeeded={rules?.faultPhotoRequired ?? true} partial={rules?.partialEnabled ?? true} canReplace={rules?.replacementEnabled ?? true} onNext={() => go(2)} />
      ) : (
        <Money job={job} body={body} photo={draft.photo} setPhoto={(photo) => setDraft((d) => ({ ...d, photo }))} onBack={() => go(1)} onDone={setDone} />
      )}
    </>
  );
}

/* ── a photo with the camera ────────────────────────────────────────── */

function PhotoButton({ label, wrong, onPhoto }: { label: string; wrong?: boolean; onPhoto: (url: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    setErr(null);
    try {
      onPhoto(await uploadProofPhoto(f));
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="min-w-0">
      <label className={`flex min-h-[60px] cursor-pointer items-center justify-center gap-2.5 rounded-full px-5 text-center text-[17px] font-extrabold focus-within:ring-2 focus-within:ring-brand ${wrong ? "bg-accent" : "border-2 border-line bg-white"}`}>
        <Camera size={22} className="shrink-0" /> {busy ? "Sending the photo…" : label}
        <input type="file" accept="image/*" capture="environment" disabled={busy} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void pick(f); }} />
      </label>
      {err && <p role="alert" className="mt-2 text-[16px] font-bold text-danger">{err}</p>}
    </div>
  );
}

const Shot = ({ url, alt, onRemove }: { url: string; alt: string; onRemove: () => void }) => (
  <span className="relative block h-24 w-24">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={fileUrl(url)!} alt={alt} className="h-full w-full rounded-[16px] object-cover" />
    <button type="button" onClick={onRemove} aria-label={`Remove: ${alt}`} className="absolute -right-2 -top-2 flex h-10 w-10 items-center justify-center rounded-full bg-ink text-white"><X size={19} /></button>
  </span>
);

/* ── 1. the items ───────────────────────────────────────────────────── */

function Items({ stops, draft, setDraft, photoNeeded, partial, canReplace, onNext }: { stops: JobStop[]; draft: Draft; setDraft: (f: (d: Draft) => Draft) => void; photoNeeded: boolean; partial: boolean; canReplace: boolean; onNext: () => void }) {
  const { marks, remedies } = draft;
  const set = (id: string, part: Partial<Mark>) => setDraft((d) => ({ ...d, marks: { ...d.marks, [id]: { ...(d.marks[id] ?? EMPTY), ...part } } }));
  const all = stops.flatMap((s) => s.items);
  const given = all.reduce((t, it) => t + (marks[it.id]?.refused ?? 0) + (marks[it.id]?.fault ?? 0), 0);

  // The first thing that is still missing, in words.
  let missing: string | null = null;
  for (const it of all) {
    const m = marks[it.id] ?? EMPTY;
    if (m.refused > 0 && !m.refusedReason) missing ??= `Why not? ${it.productName}`;
    if (m.fault > 0 && !m.faultReason) missing ??= `What is wrong? ${it.productName}`;
    if (m.fault > 0 && m.faultReason && m.faultReason !== "missing" && photoNeeded && !m.photos.length) missing ??= `Take a photo: ${it.productName}`;
  }
  if (!partial) for (const s of stops) {
    const back = s.items.map((it) => (marks[it.id]?.refused ?? 0) + (marks[it.id]?.fault ?? 0));
    if (back.some((n) => n > 0) && s.items.some((it, i) => back[i] < it.quantity)) missing ??= `${s.shop.name}: all or nothing. Give back everything of this shop, or keep everything.`;
  }

  const everything = (s: JobStop, as: "taken" | "refused" | "fault") =>
    setDraft((d) => ({ ...d, marks: { ...d.marks, ...Object.fromEntries(s.items.map((it) => [it.id, { ...(d.marks[it.id] ?? EMPTY), refused: as === "refused" ? it.quantity : 0, fault: as === "fault" ? it.quantity : 0 }])) } }));

  return (
    <>
      <Page bottom="bar">
        <h1 className="mt-2 text-balance text-[34px] font-extrabold leading-[1.03] tracking-[-0.045em] max-[359px]:text-[29px]">Let the customer look at everything</h1>
        <p className="text-[17px] leading-relaxed text-ink-muted">All is marked as taken. Change only what comes back.</p>
        {stops.map((s) => (
          <section key={s.id} className="mt-3">
            <Label className="mb-3">{s.shop.name}</Label>
            <ul className="space-y-3">{s.items.map((it) => <li key={it.id}><Item it={it} m={marks[it.id] ?? EMPTY} set={(p) => set(it.id, p)} photoNeeded={photoNeeded} /></li>)}</ul>
            {s.items.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={`Everything of ${s.shop.name}`}>
                {([["taken", "All taken"], ["refused", "All refused"], ["fault", "All wrong"]] as const).map(([k, l]) => <button key={k} type="button" onClick={() => everything(s, k)} className="min-h-[48px] rounded-full bg-surface-sunken px-[18px] text-[16px] font-bold active:bg-brand-light">{l}</button>)}
              </div>
            )}
            {canReplace && s.items.some((it) => (marks[it.id]?.fault ?? 0) > 0) && (
              <fieldset className="mt-4 rounded-[24px] bg-accent-light p-[18px]">
                <legend className="sr-only">What the customer wants</legend>
                <p className="text-[18px] font-extrabold leading-snug">Ask the customer: what do you want?</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {([["replacement", "The right item"], ["refund", "Money back"]] as const).map(([r, l]) => {
                    const on = (remedies[s.orderId] ?? "replacement") === r;
                    return <button key={r} type="button" aria-pressed={on} onClick={() => setDraft((d) => ({ ...d, remedies: { ...d.remedies, [s.orderId]: r } }))} className={`min-h-[56px] rounded-[18px] border-2 px-2 text-[17px] font-extrabold leading-tight ${on ? "border-brand bg-white" : "border-transparent"}`}>{l}</button>;
                  })}
                </div>
              </fieldset>
            )}
          </section>
        ))}
      </Page>
      <BottomBar>
        {missing && <p role="status" className="mb-2.5 break-words text-center text-[16px] font-bold leading-snug text-accent-tint">{missing}</p>}
        <Button onClick={onNext} disabled={!!missing} iconRight={ArrowRight} className="w-full">{given === 0 ? "They take everything" : "Next: the money"}</Button>
      </BottomBar>
    </>
  );
}

const WHAT = [["taken", "Taken"], ["refused", "Refused"], ["fault", "Wrong item"]] as const;

function Item({ it, m, set, photoNeeded }: { it: JobItem; m: Mark; set: (p: Partial<Mark>) => void; photoNeeded: boolean }) {
  const taken = it.quantity - m.refused - m.fault;
  const state = m.fault > 0 ? "fault" : m.refused > 0 ? "refused" : "taken";
  const count = (k: "refused" | "fault", d: number) => {
    const n = m[k] + d;
    if (n >= 0 && taken - d >= 0) set({ [k]: n });
  };
  return (
    <div className={`rounded-[24px] border-2 p-3.5 ${state === "taken" ? "border-line" : state === "fault" ? "border-danger bg-danger-light" : "border-accent bg-accent-light"}`}>
      <div className="flex items-center gap-3.5">
        <ItemThumb item={it} size={76} />
        <span className="min-w-0 flex-1"><b className="block break-words text-[19px] font-extrabold leading-tight tracking-[-0.02em]">{it.quantity > 1 ? `${it.quantity} × ` : ""}{it.productName}</b><span className="mt-0.5 block break-words text-[16px] leading-snug text-ink-muted">{it.variantLabel ? `${it.variantLabel}, ` : ""}{money(it.unitPrice)}{it.quantity > 1 ? " each" : ""}</span></span>
      </div>

      {it.quantity === 1 ? (
        <div className="mt-3.5 grid grid-cols-3 gap-1.5" role="group" aria-label={it.productName}>
          {WHAT.map(([k, l]) => <button key={k} type="button" aria-pressed={state === k} onClick={() => set({ refused: k === "refused" ? 1 : 0, fault: k === "fault" ? 1 : 0 })} className={`min-h-[56px] rounded-[16px] px-1 text-[16px] font-extrabold leading-tight max-[359px]:text-[15px] ${state === k ? (k === "taken" ? "bg-brand text-white" : k === "refused" ? "bg-accent" : "bg-danger text-white") : "bg-surface-sunken"}`}>{l}</button>)}
        </div>
      ) : (
        <div className="mt-3.5 space-y-2 rounded-[18px] bg-white p-3">
          <p className="flex items-center justify-between text-[18px] font-extrabold"><span>Taken</span><span className="w-12 text-center">{taken}</span></p>
          {(["refused", "fault"] as const).map((k) => (
            <div key={k} className="flex items-center justify-between gap-2">
              <span className="min-w-0 text-[17px] font-bold leading-tight">{k === "refused" ? "Refused" : "Wrong item"}</span>
              <span className="flex shrink-0 items-center gap-1">
                <button type="button" aria-label={`One less: ${k === "refused" ? "refused" : "wrong"}`} disabled={m[k] === 0} onClick={() => count(k, -1)} className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-sunken disabled:opacity-40"><Minus size={20} /></button>
                <b className="w-9 text-center text-[20px] font-extrabold">{m[k]}</b>
                <button type="button" aria-label={`One more: ${k === "refused" ? "refused" : "wrong"}`} disabled={taken === 0} onClick={() => count(k, 1)} className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-sunken disabled:opacity-40"><Plus size={20} /></button>
              </span>
            </div>
          ))}
        </div>
      )}

      {m.refused > 0 && <Why title="The item is right. Why not?" options={REFUSED_REASONS} value={m.refusedReason} onPick={(refusedReason) => set({ refusedReason })} />}
      {m.fault > 0 && (
        <>
          <Why title="What is wrong?" options={FAULT_REASONS} value={m.faultReason} onPick={(faultReason) => set({ faultReason })} />
          {m.faultReason === "missing" && <p className="mt-3 text-[16px] font-bold leading-snug">You ticked it at the shop. The office looks at it.</p>}
          {m.faultReason && m.faultReason !== "missing" && (
            <div className="mt-4 space-y-3">
              {m.photos.length > 0 && <div className="flex flex-wrap gap-4">{m.photos.map((u, i) => <Shot key={u} url={u} alt={`Photo ${i + 1} of ${it.productName}`} onRemove={() => set({ photos: m.photos.filter((x) => x !== u) })} />)}</div>}
              {m.photos.length < 3 && <PhotoButton label={m.photos.length ? "One more photo" : photoNeeded ? "Take a photo of it" : "Take a photo, if you want"} wrong={photoNeeded && !m.photos.length} onPhoto={(u) => set({ photos: [...m.photos, u] })} />}
            </div>
          )}
        </>
      )}
    </div>
  );
}

const Why = ({ title, options, value, onPick }: { title: string; options: readonly { value: string; label: string }[]; value: string; onPick: (v: string) => void }) => (
  <div className="mt-4" role="group" aria-label={title}>
    <p className="text-[17px] font-extrabold leading-snug">{title}</p>
    <div className="mt-2.5 flex flex-wrap gap-2">{options.map((o) => <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onPick(o.value)} className={`min-h-[48px] rounded-full px-4 text-left text-[16px] font-bold leading-tight ${value === o.value ? "bg-brand text-white" : "bg-white ring-2 ring-inset ring-line"}`}>{o.label}</button>)}</div>
  </div>
);

/* ── 2. the money: every number comes from the server ───────────────── */

function Money({ job, body, photo, setPhoto, onBack, onDone }: { job: JobDetail; body: DoorBody; photo: string | null; setPhoto: (u: string | null) => void; onBack: () => void; onDone: (r: DoorDone) => void }) {
  const router = useRouter();
  const [feePaid, setFeePaid] = useState<boolean | null>(null);
  const [preview, setPreview] = useState<DoorPreview | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  const [inHand, setInHand] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // A new answer about the delivery money changes the cash: nothing can be
  // finished with the old amount.
  useEffect(() => {
    let live = true;
    setFailed(null);
    setInHand(false);
    setPreview((p) => (feePaid === null ? null : p && { ...p, cashToCollect: -1 }));
    previewDoor(job.id, feePaid === null ? body : { ...body, feePaid }).then((p) => live && setPreview(p)).catch((e) => live && setFailed(errorText(e)));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id, feePaid, again]);

  async function finish() {
    if (!preview) return;
    setBusy(true);
    setErr(null);
    try {
      onDone(await submitDoor(job.id, { ...body, cashCollected: preview.cashToCollect > 0 ? inHand : undefined, feePaid: preview.feeQuestion ? feePaid ?? undefined : undefined, photoUrl: photo ?? undefined }));
    } catch (e) {
      // The internet can break after the server wrote it down: look first, so
      // nothing is asked or taken twice.
      const now = await getJob(job.id).catch(() => null);
      if (now && now.status !== "ON_THE_WAY") return router.replace(`/jobs/${job.id}`);
      setErr(e instanceof ApiError && e.status === 0 ? "It wasn't sent: no internet. Stay with the customer and press Finish again." : errorText(e));
      setBusy(false);
    }
  }

  if (failed) return <Page bottom="none" className="pt-4"><ErrorState message={failed} onRetry={() => setAgain((n) => n + 1)} /><Button variant="secondary" onClick={onBack}>Back to the items</Button></Page>;
  if (!preview) return <FullLoader label="How much to take…" />;

  const waiting = preview.cashToCollect < 0;
  const cash = Math.max(0, preview.cashToCollect);
  const ask = preview.feeQuestion;
  const ready = !waiting && (cash <= 0 || inHand) && (!ask || feePaid !== null) && (!preview.needsProofPhoto || !!photo);
  const need = ask && feePaid === null ? "Say if they paid the delivery" : cash > 0 && !inHand ? "Count the cash and tick the box" : preview.needsProofPhoto && !photo ? "Take a photo" : null;

  return (
    <>
      <Page bottom="bar">
        {ask && (
          <section className="mt-2 rounded-[28px] bg-accent-light p-5">
            <p className="text-balance text-[27px] font-extrabold leading-[1.08] tracking-[-0.04em]">Ask for {money(ask.amount)} for the delivery</p>
            <p className="mt-2 text-[17px] leading-snug">They refuse items that are right, so the delivery is for them to pay. Did they pay?</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">{([[true, "Yes"], [false, "No"]] as const).map(([v, l]) => <button key={l} type="button" aria-pressed={feePaid === v} onClick={() => setFeePaid(v)} className={`min-h-[60px] rounded-[18px] border-2 text-[20px] font-extrabold ${feePaid === v ? "border-brand bg-brand text-white" : "border-transparent bg-white"}`}>{l}</button>)}</div>
          </section>
        )}

        {waiting ? <div className="h-[170px] animate-pulse rounded-[28px] bg-surface-sunken motion-reduce:animate-none" /> : ask && feePaid === null ? null : cash > 0 ? (
          <section className="mt-2 rounded-[28px] bg-accent-soft p-5">
            <p className="text-[18px] font-bold">Take in cash</p>
            <p className="mt-1 text-[64px] font-extrabold leading-none tracking-[-0.055em] max-[359px]:text-[52px]">{money(cash)}</p>
            <div className="mt-5 space-y-1.5">{preview.shops.filter((s) => s.cash > 0).map((s) => <Row key={s.orderId} label={<span className="text-ink-soft">{s.shopName}</span>} value={money(s.cash)} />)}</div>
            {(preview.deliveryPaid ?? 0) > 0 && <p className="mt-4 text-[17px] leading-snug">The {money(preview.deliveryPaid ?? 0)} for delivery is paid. <b className="font-extrabold">Don&apos;t take it again.</b></p>}
          </section>
        ) : (
          <section className="mt-2 rounded-[28px] bg-brand-light p-5">
            <p className="text-[38px] font-extrabold leading-none tracking-[-0.045em]">Take no money</p>
            <p className="mt-2.5 text-[17px] leading-snug">{preview.allShopFault ? "Everything is the shop's mistake. The customer pays nothing." : ask ? "They didn't pay the delivery. We write it down." : "It is paid already."}</p>
          </section>
        )}

        {!waiting && cash > 0 && <CheckRow checked={inHand} onChange={setInHand} title={`I have ${money(cash)} in my hand`} sub="I counted it" />}

        {(preview.refundToCustomer > 0 || preview.heldForCorrectItem > 0) && (
          <div className="rounded-[24px] bg-surface-sunken p-[18px] text-[17px] leading-snug">
            <p className="font-extrabold">Say this to the customer</p>
            {preview.refundToCustomer > 0 && <p className="mt-1.5">Bakhaar sends {money(preview.refundToCustomer)} back to your Zaad or eDahab.</p>}
            {preview.heldForCorrectItem > 0 && <p className="mt-1.5">Bakhaar keeps your {money(preview.heldForCorrectItem)} safe until you have the right item or your money back.</p>}
          </div>
        )}

        <section className="mt-3">
          <Label className="mb-3">{preview.needsProofPhoto ? "A photo of the delivery" : "A photo, if you want"}</Label>
          {photo ? <Shot url={photo} alt="Photo of the delivery" onRemove={() => setPhoto(null)} /> : <PhotoButton label="Take a photo" wrong={preview.needsProofPhoto} onPhoto={setPhoto} />}
        </section>
        {preview.goodsToStore > 0 && <p className="rounded-[24px] bg-accent-light p-[18px] text-[17px] font-bold leading-snug">Keep the refused items in your bag. Take them to the Bakhaar store, not to the shop.</p>}
        <InlineError message={err} />
      </Page>
      <BottomBar>
        {need && !waiting && <p className="mb-2.5 text-center text-[16px] font-bold leading-snug text-accent-tint">{need}</p>}
        <Button onClick={finish} loading={busy} disabled={!ready} className="w-full">Finish</Button>
        <TextButton onClick={onBack}>Back to the items</TextButton>
      </BottomBar>
    </>
  );
}

/* ── finished ───────────────────────────────────────────────────────── */

function Finished({ job, result: r }: { job: JobDetail; result: DoorDone }) {
  const refused = r.status === "CANCELLED";
  return (
    <Page bottom="none" className="!pt-8">
      <div className={`rounded-[28px] p-6 ${refused ? "bg-accent-light" : "bg-brand-light"}`}>
        <span aria-hidden="true" className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-brand text-white"><Check size={40} strokeWidth={3} /></span>
        <h1 className="mt-5 text-[42px] font-extrabold leading-none tracking-[-0.05em]">{refused ? "Written down" : "Delivered"}</h1>
        <p className="mt-2 break-words text-[17px]">{job.customer.name}, {job.jobNumber}</p>
        <div className="mt-6 space-y-2.5">
          <Row label="Cash you took" value={money(r.collected)} />
          <Row label="You earn" value={`+${money(r.driverPay)}`} strong />
        </div>
      </div>
      {r.goodsToStore > 0 && (
        <div className="rounded-[28px] bg-accent-soft p-5">
          <p className="text-balance text-[24px] font-extrabold leading-tight tracking-[-0.035em]">Take the refused items to the Bakhaar store</p>
          <p className="mt-2 text-[17px] leading-snug">{r.payHeld ? "You get your money for this trip when the store has them." : "The store writes them down."}</p>
          <Button href="/store" variant="white" className="mt-4 w-full">See the items</Button>
        </div>
      )}
      <Button href="/dashboard" className="w-full">Go on <ArrowRight size={20} className="inline" /></Button>
    </Page>
  );
}
