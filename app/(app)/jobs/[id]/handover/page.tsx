// app/(app)/jobs/[id]/handover/page.tsx — with the customer.
//
// One question: do they keep everything? Yes → the cash. Only after No:
//   what comes back → how many → why → (what is wrong → a photo) →
//   the right item or the money back → the cash
// The phone only says WHAT happened. Every amount comes from the server.
// Everything stays on the phone until it is finished (lib/draft.ts).
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Banknote, Camera, Check, Loader2, Minus, Package, Plus, Store, Undo2, User, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import { errorText, useAsync } from "@/lib/driver";
import { fileUrl, getJob, uploadProofPhoto, type JobDetail, type JobItem, type JobStop } from "@/lib/jobs";
import { FAULT_REASONS, REFUSED_REASONS, previewDoor, submitDoor, type DoorBody, type DoorDone, type DoorPreview } from "@/lib/door";
import { dropDraft, useDraft } from "@/lib/draft";
import { cash, firstName, money } from "@/lib/format";
import { itemSub } from "@/lib/place";
import { T } from "@/lib/lang";
import { Amount, Back, Big, Choice, Giant, Huge, Kicker, Photo, Problem, Say, Screen, Small, Tiles, Wait, Wrong } from "@/components/kit";

/** What comes back of one product. */
interface Mark {
  refused: number;
  fault: number;
  refusedReason: string;
  faultReason: string;
  photos: string[];
}
interface Draft {
  /** The screens the driver went through; the last one is open. "why:<item id>" */
  path: string[];
  back: string[];
  count: Record<string, number>;
  marks: Record<string, Mark>;
  remedies: Record<string, "replacement" | "refund">;
  proof: string | null;
}
const EMPTY: Mark = { refused: 0, fault: 0, refusedReason: "", faultReason: "", photos: [] };
const START: Draft = { path: ["ask"], back: [], count: {}, marks: {}, remedies: {}, proof: null };

export default function DoorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: job, error, reload } = useAsync(() => getJob(id), [id]);
  const key = `bakhaar_door2_${id}`;
  const [d, setD] = useDraft<Draft>(key, START);
  const [rules, setRules] = useState({ partialEnabled: true, faultPhotoRequired: true, replacementEnabled: true });
  const [done, setDone] = useState<DoorDone | null>(null);

  const stops = useMemo(() => (job?.stops ?? []).filter((s) => s.status === "COLLECTED"), [job]);
  const items = useMemo(() => stops.flatMap((s) => s.items), [stops]);
  const open = job?.status === "ON_THE_WAY";

  // Is a photo needed, may one item come back alone: the office decides.
  useEffect(() => {
    if (open) previewDoor(id, { lines: [] }).then((p) => p.rules && setRules(p.rules)).catch(() => undefined);
  }, [open, id]);
  useEffect(() => {
    if (job && !open && !done) router.replace(`/jobs/${id}`);
  }, [job, open, done, id, router]);

  if (error && !job) return <Problem text={error} again={reload} />;
  if (!job) return <Wait />;
  if (done) return <Finished job={job} r={done} />;
  if (!open) return <Wait />;

  const name = firstName(job.customer.name);
  const [step, sid] = d.path[d.path.length - 1].split(":");
  const item = items.find((it) => it.id === sid);
  const m = d.marks[sid] ?? EMPTY;

  const go = (next: string, part: Partial<Draft> = {}) => {
    setD((x) => ({ ...x, ...part, path: [...x.path, next] }));
    window.scrollTo({ top: 0 });
  };
  const goBack = () => {
    if (d.path.length < 2) return router.push(`/jobs/${id}`);
    setD((x) => ({ ...x, path: x.path.slice(0, -1) }));
    window.scrollTo({ top: 0 });
  };
  const withMark = (part: Partial<Mark>) => ({ marks: { ...d.marks, [sid]: { ...m, ...part } } });

  // Every product that comes back gets its own questions; then the shops that made a mistake; then the money.
  const askItem = (it: JobItem) => (it.quantity > 1 && rules.partialEnabled ? `count:${it.id}` : `why:${it.id}`);
  const wrongShops = (marks: Draft["marks"]) => (rules.replacementEnabled ? stops.filter((s) => s.items.some((it) => d.back.includes(it.id) && (marks[it.id]?.fault ?? 0) > 0)) : []);
  const afterItem = (marks: Draft["marks"]) => {
    const list = items.filter((it) => d.back.includes(it.id));
    const next = list[list.findIndex((it) => it.id === sid) + 1];
    if (next) return askItem(next);
    const shop = wrongShops(marks)[0];
    return shop ? `remedy:${shop.orderId}` : "money";
  };

  const top = <Back onClick={goBack}>{item ? item.productName : T("With {name}", { name })}</Back>;

  if (step === "which") {
    const all = d.back.length === items.length;
    const tap = (x: string) => setD((v) => {
      // The office can say: a shop's items come back all together or not at all.
      const group = rules.partialEnabled ? [x] : stops.find((s) => s.items.some((it) => it.id === x))!.items.map((it) => it.id);
      return { ...v, back: v.back.includes(x) ? v.back.filter((y) => !group.includes(y)) : [...v.back, ...group] };
    });
    const first = items.find((it) => d.back.includes(it.id));
    return (
      <Screen top={top} foot={first ? <Big onClick={() => go(askItem(first))}>{T("Next")}</Big> : <Big onClick={() => go("money")}>{T("They keep everything")}</Big>}>
        <Huge max={48} className="mt-6 short:mt-3">{T("Touch what comes back")}</Huge>
        <Tiles mark="back" items={items.map((it) => ({ id: it.id, name: it.productName, sub: [itemSub(it), money(it.unitPrice)].join(", "), image: it.imageUrl }))} on={(x) => d.back.includes(x)} onTap={tap} />
        {items.length > 1 && <button type="button" onClick={() => setD((v) => ({ ...v, back: all ? [] : items.map((it) => it.id) }))} className="mt-7 short:mt-3 min-h-[56px] rounded-full bg-surface-sunken px-6 py-2 text-[19px] font-extrabold">{all ? T("Nothing comes back") : T("Everything comes back")}</button>}
      </Screen>
    );
  }

  if (step === "count" && item) {
    const n = d.count[sid] ?? item.quantity;
    const set = (v: number) => setD((x) => ({ ...x, count: { ...x.count, [sid]: v } }));
    return (
      <Screen top={top} foot={<Big onClick={() => go(`why:${sid}`)}>{T("Next")}</Big>}>
        <Huge max={48} className="mt-6 short:mt-3">{T("How many come back?")}</Huge>
        <div className="flex flex-1 items-center justify-between gap-3 py-8">
          <button type="button" aria-label={T("One less")} disabled={n <= 1} onClick={() => set(n - 1)} className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-full bg-surface-sunken disabled:opacity-40"><Minus size={42} strokeWidth={3} /></button>
          <p className="text-center text-[104px] font-extrabold leading-none tracking-[-0.06em] max-[359px]:text-[80px]" aria-live="polite">{n}<span className="mt-2 block text-[19px] font-bold tracking-normal">{T("of {n}", { n: item.quantity })}</span></p>
          <button type="button" aria-label={T("One more")} disabled={n >= item.quantity} onClick={() => set(n + 1)} className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-full bg-accent disabled:opacity-40"><Plus size={42} strokeWidth={3} /></button>
        </div>
      </Screen>
    );
  }

  if (step === "why" && item) {
    const n = item.quantity > 1 && rules.partialEnabled ? d.count[sid] ?? item.quantity : item.quantity;
    return (
      <Screen top={top} foot={n > 1 ? <Small onClick={() => go(`split:${sid}`, withMark({ refused: n - 1, fault: 1 }))}>{T("Not the same for all {n}", { n })}</Small> : undefined}>
        <div className="mb-6 mt-6 short:mt-3 flex items-center gap-4"><Photo src={item.imageUrl} name={item.productName} className="h-[96px] w-[96px] short:h-14 short:w-14 short:rounded-[16px] shrink-0 rounded-[26px]" /><Huge max={60}>{T("Why?")}</Huge></div>
        <div className="flex flex-1 flex-col gap-3.5">
          <Giant look="peach" icon={<User size={50} strokeWidth={2.8} />} sub={T("The item is right")} onClick={() => go(`refuse:${sid}`, withMark({ refused: n, fault: 0 }))}>{T("{name} doesn't want it", { name })}</Giant>
          <Giant look="red" icon={<Store size={50} strokeWidth={2.8} />} sub={T("Wrong, broken or missing")} onClick={() => go(`wrong:${sid}`, withMark({ refused: 0, fault: n }))}>{T("The shop made a mistake")}</Giant>
        </div>
      </Screen>
    );
  }

  if (step === "split" && item) {
    const n = m.refused + m.fault;
    const move = (by: number) => setD((x) => ({ ...x, ...withMark({ refused: m.refused - by, fault: m.fault + by }) }));
    const line = (label: string, v: number, by: number) => (
      <div className="flex items-center justify-between gap-3 rounded-[28px] bg-surface-sunken p-4 pl-5"><b className="min-w-0 break-words text-[20px] font-extrabold leading-tight">{label}</b><span className="flex shrink-0 items-center gap-3"><b className="w-9 text-center text-[36px] font-extrabold leading-none">{v}</b><button type="button" aria-label={`${T("One more")}: ${label}`} disabled={n - v <= 1} onClick={() => move(by)} className="flex h-16 w-16 items-center justify-center rounded-full bg-accent disabled:opacity-40"><Plus size={30} strokeWidth={3} /></button></span></div>
    );
    return (
      <Screen top={top} foot={<Big onClick={() => go(`refuse:${sid}`)}>{T("Next")}</Big>}>
        <Huge max={48} className="mb-7 mt-6 short:mt-3">{T("{n} come back", { n })}</Huge>
        <div className="space-y-3">{line(T("{name} doesn't want it", { name }), m.refused, -1)}{line(T("The shop made a mistake"), m.fault, 1)}</div>
      </Screen>
    );
  }

  if (step === "refuse" && item) return (
    <Screen top={top}>
      <Huge max={48} className="mb-6 mt-6 short:mt-3">{T("Why not?")}</Huge>
      <div className="space-y-2.5">{REFUSED_REASONS.map((r) => <Choice key={r.value} onClick={() => { const next = withMark({ refusedReason: r.value }); go(m.fault > 0 ? `wrong:${sid}` : afterItem(next.marks), next); }}>{T(r.label)}</Choice>)}</div>
    </Screen>
  );

  if (step === "wrong" && item) return (
    <Screen top={top} foot={<p className="text-[18px] font-bold leading-snug">{T("Next you take a photo, so the shop can see it.")}</p>}>
      <Huge max={48} className="mb-6 mt-6 short:mt-3">{T("What is wrong?")}</Huge>
      <div className="space-y-2.5">{FAULT_REASONS.map((r) => <Choice key={r.value} onClick={() => { const next = withMark({ faultReason: r.value, photos: r.value === "missing" ? [] : m.photos }); go(r.value === "missing" ? afterItem(next.marks) : `photo:${sid}`, next); }}>{T(r.label)}</Choice>)}</div>
    </Screen>
  );

  if (step === "photo" && item) return (
    <PhotoScreen title={T("Show what is wrong")} top={<Back light onClick={goBack}>{item.productName}</Back>} photos={m.photos} max={3} needed={rules.faultPhotoRequired}
      onChange={(photos) => setD((x) => ({ ...x, ...withMark({ photos }) }))} onNext={() => go(afterItem(d.marks))} />
  );

  if (step === "remedy") {
    const list = wrongShops(d.marks);
    const at = list.findIndex((s) => s.orderId === sid);
    const shop = list[at];
    if (shop) {
      const pick = (r: "replacement" | "refund") => go(list[at + 1] ? `remedy:${list[at + 1].orderId}` : "money", { remedies: { ...d.remedies, [sid]: r } });
      return (
        <Screen top={<Back onClick={goBack}>{shop.shop.name}</Back>}>
          <Huge max={44} className="mb-6 mt-6 short:mt-3">{T("Ask {name}: what do you want?", { name })}</Huge>
          <div className="flex flex-1 flex-col gap-3.5 pb-1">
            <Giant look="mint" icon={<Package size={50} strokeWidth={2.6} />} onClick={() => pick("replacement")}>{T("The right item")}</Giant>
            <Giant look="peach" icon={<Banknote size={50} strokeWidth={2.6} />} onClick={() => pick("refund")}>{T("My money back")}</Giant>
          </div>
        </Screen>
      );
    }
  }

  if (step === "money") return <Money job={job} name={name} body={bodyOf(stops, d)} proof={d.proof} setProof={(proof) => setD((x) => ({ ...x, proof }))} onBack={goBack} onDone={(r) => { setDone(r); dropDraft(key); window.scrollTo({ top: 0 }); }} />;

  return (
    <Screen top={top}>
      <Huge max={46} className="mt-6 short:mt-3">{T("Does {name} keep everything?", { name })}</Huge>
      <div className="mt-5 flex flex-wrap gap-2.5">{items.slice(0, 4).map((it) => <Photo key={it.id} src={it.imageUrl} name={it.productName} className="h-[72px] w-[72px] short:h-12 short:w-12 short:rounded-[14px] rounded-[20px]" />)}{items.length > 4 && <span className="flex h-[72px] w-[72px] short:h-12 short:w-12 short:rounded-[14px] items-center justify-center rounded-[20px] bg-surface-sunken text-[21px] font-extrabold">+{items.length - 4}</span>}</div>
      <div className="mt-6 short:mt-3 flex flex-1 flex-col gap-3.5">
        <Giant look="dark" icon={<Check size={54} strokeWidth={3.4} />} onClick={() => go("money", { back: [], marks: {}, count: {}, remedies: {} })}>{T("Yes, everything")}</Giant>
        <Giant look="peach" icon={<Undo2 size={52} strokeWidth={3} />} onClick={() => go("which")}>{T("No, something comes back")}</Giant>
      </div>
    </Screen>
  );
}

function bodyOf(stops: JobStop[], d: Draft): DoorBody {
  return {
    lines: stops.flatMap((s) => s.items.map((it) => {
      const m = d.back.includes(it.id) ? d.marks[it.id] ?? EMPTY : EMPTY;
      return { orderItemId: it.id, taken: it.quantity - m.refused - m.fault, refused: m.refused, fault: m.fault, refusedReason: m.refused > 0 ? m.refusedReason : undefined, faultReason: m.fault > 0 ? m.faultReason : undefined, photos: m.fault > 0 && m.faultReason !== "missing" ? m.photos : undefined };
    })),
    remedies: Object.fromEntries(stops.filter((s) => d.remedies[s.orderId] && s.items.some((it) => d.back.includes(it.id) && (d.marks[it.id]?.fault ?? 0) > 0)).map((s) => [s.orderId, d.remedies[s.orderId]])),
  };
}

/* ── the camera ─────────────────────────────────────────────────────── */

function PhotoScreen({ title, top, photos, max, needed, onChange, onNext }: { title: string; top: React.ReactNode; photos: string[]; max: number; needed: boolean; onChange: (p: string[]) => void; onNext: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pick(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    setErr(null);
    try {
      onChange([...photos, await uploadProofPhoto(f)]);
    } catch (e) {
      setErr(T(errorText(e)));
    } finally {
      setBusy(false);
    }
  }
  const has = photos.length > 0;
  const input = <input type="file" accept="image/*" capture="environment" disabled={busy} className="sr-only" aria-label={T("Take a photo")} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void pick(f); }} />;
  return (
    <Screen tone="black" top={top} foot={<>
      <Wrong>{err}</Wrong>
      {has ? <Big look="orange" busy={busy} onClick={onNext}>{T("Next")}</Big> : !needed && <Small onClick={onNext}>{T("Without a photo")}</Small>}
      {has && photos.length < max && <label className="mt-1 flex min-h-[56px] cursor-pointer items-center justify-center gap-2.5 px-3 text-center text-[19px] font-bold focus-within:underline"><Camera size={25} />{T("One more photo")}{input}</label>}
    </>}>
      <Huge max={46} className="mt-6 short:mt-3">{title}</Huge>
      {has ? (
        <div className={`mt-6 grid gap-3 ${photos.length > 1 ? "grid-cols-2" : ""}`}>{photos.map((u, i) => (
          <span key={u} className="relative block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fileUrl(u)!} alt={T("Photo {n}", { n: i + 1 })} className={`w-full rounded-[28px] object-cover ${photos.length > 1 ? "h-[190px]" : "h-[46dvh]"}`} />
            <button type="button" onClick={() => onChange(photos.filter((x) => x !== u))} aria-label={T("Remove photo {n}", { n: i + 1 })} className="absolute right-2.5 top-2.5 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-ink text-white"><X size={26} strokeWidth={3} /></button>
          </span>
        ))}</div>
      ) : (
        <label className="my-6 flex min-h-[200px] flex-1 cursor-pointer flex-col items-center justify-center gap-5 rounded-[36px] border-[5px] border-white/90 p-5 text-center focus-within:border-accent">
          <span className="flex h-[132px] w-[132px] short:h-24 short:w-24 items-center justify-center rounded-full bg-accent text-ink">{busy ? <Loader2 size={58} className="animate-spin" /> : <Camera size={60} strokeWidth={2.2} />}</span>
          <b className="text-[24px] font-extrabold leading-tight">{busy ? T("Sending the photo…") : T("Take a photo")}</b>
          {input}
        </label>
      )}
    </Screen>
  );
}

/* ── the money: every number comes from the server ──────────────────── */

function Money({ job, name, body, proof, setProof, onBack, onDone }: { job: JobDetail; name: string; body: DoorBody; proof: string | null; setProof: (u: string | null) => void; onBack: () => void; onDone: (r: DoorDone) => void }) {
  const router = useRouter();
  const { data: p, error, reload } = useAsync<DoorPreview>(() => previewDoor(job.id, body), [job.id]);
  const [photoOk, setPhotoOk] = useState(false);
  const [noFee, setNoFee] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function finish(feePaid?: boolean) {
    if (!p || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const hasCash = p.feeQuestion ? feePaid : p.cashToCollect > 0;
      onDone(await submitDoor(job.id, { ...body, cashCollected: hasCash ? true : undefined, feePaid: p.feeQuestion ? feePaid : undefined, photoUrl: proof ?? undefined }));
    } catch (e) {
      // The internet can break after the server wrote it down: look first, so
      // nothing is asked or taken twice.
      const now = await getJob(job.id).catch(() => null);
      if (now && now.status !== "ON_THE_WAY") return router.replace(`/jobs/${job.id}`);
      setErr(T(e instanceof ApiError && e.status === 0 ? "It wasn't sent: no internet. Stay with the customer and press again." : errorText(e)));
      setBusy(false);
    }
  }

  if (error) return <Problem text={error} again={reload} foot={<Small onClick={onBack}>{T("Back")}</Small>} />;
  if (!p) return <Wait />;
  const top = <Back onClick={noFee ? () => setNoFee(false) : onBack}>{T("With {name}", { name })}</Back>;

  if (p.needsProofPhoto && !photoOk) return <PhotoScreen title={T("Take a photo of the delivery")} top={<Back light onClick={onBack}>{T("With {name}", { name })}</Back>} photos={proof ? [proof] : []} max={1} needed onChange={(x) => setProof(x[0] ?? null)} onNext={() => setPhotoOk(true)} />;

  const promise = <>
    {p.refundToCustomer > 0 && <Say className="font-bold">{T("Tell {name}: Bakhaar sends {money} back to your Zaad or eDahab.", { name, money: money(p.refundToCustomer) })}</Say>}
    {p.heldForCorrectItem > 0 && <Say className="font-bold">{T("Tell {name}: Bakhaar keeps your {money} safe until you have the right item or your money back.", { name, money: money(p.heldForCorrectItem) })}</Say>}
  </>;

  if (p.feeQuestion && !noFee) return (
    <Screen tone="peach" top={top} foot={<>
      <Wrong>{err}</Wrong>
      <p className="mb-3 text-[22px] font-extrabold tracking-[-0.03em]">{T("Did you get it?")}</p>
      <div className="grid grid-cols-2 gap-3">
        <Big tall busy={busy} onClick={() => finish(true)}>{T("Yes")}</Big>
        <Big tall look="white" off={busy} onClick={() => setNoFee(true)}>{T("No")}</Big>
      </div>
    </>}>
      <p className="mt-8 short:mt-3 break-words text-[25px] font-extrabold leading-tight tracking-[-0.035em]">{T("{name} keeps nothing. Ask for the delivery:", { name })}</p>
      <div className="mt-3"><Amount>{cash(p.feeQuestion.amount)}</Amount></div>
      {promise}
    </Screen>
  );

  if (p.cashToCollect > 0 && !noFee) {
    const fee = p.shops.reduce((t, s) => t + (s.isCod && !s.deliveryPaid ? Math.min(s.deliveryFee, s.cash) : 0), 0);
    return (
      <Screen tone="orange" top={top} foot={<><Wrong>{err}</Wrong><Big tall look="ink" busy={busy} onClick={() => finish()}>{T("I have the money")}</Big><p className="mt-3 text-center text-[17px] font-bold">{T("Count it first. Then press.")}</p></>}>
        <Kicker className="mt-12 short:mt-3 !text-[26px] !font-extrabold tracking-[-0.035em]">{T("Take in cash")}</Kicker>
        <Amount>{cash(p.cashToCollect)}</Amount>
        <Say className="!mt-5 font-bold">{fee > 0 ? T("Products {a} and delivery {b}.", { a: cash(p.cashToCollect - fee), b: cash(fee) }) : (p.deliveryPaid ?? 0) > 0 ? T("Only the products. The {b} for the delivery is paid: don't take it again.", { b: cash(p.deliveryPaid) }) : T("For the products.")}</Say>
        {promise}
      </Screen>
    );
  }

  return (
    <Screen tone="mint" middle top={top} foot={<><Wrong>{err}</Wrong><Big busy={busy} onClick={() => finish(p.feeQuestion ? false : undefined)}>{T("Finish")}</Big></>}>
      <Huge max={82}>{T("Take no money")}</Huge>
      <Say className="!text-[23px] font-bold">{noFee ? T("{name} didn't pay for the delivery. The office will know.", { name }) : p.allShopFault ? T("Everything is the shop's mistake.") : T("It is paid already.")}</Say>
      {promise}
    </Screen>
  );
}

/* ── finished ───────────────────────────────────────────────────────── */

function Finished({ job, r }: { job: JobDetail; r: DoorDone }) {
  const kept = r.status === "DELIVERED";
  const name = firstName(job.customer.name);
  return (
    <Screen tone={kept ? "green" : "peach"} middle foot={<Big look="ink" href="/dashboard">{T("Next")}</Big>}>
      <span aria-hidden="true" className="mb-7 flex h-[124px] w-[124px] short:mb-4 short:h-20 short:w-20 items-center justify-center rounded-full bg-brand text-white">{kept ? <Check size={72} strokeWidth={3.4} /> : <Undo2 size={64} strokeWidth={3} />}</span>
      <Huge max={74}>{kept ? T("Delivered") : T("{name} keeps nothing", { name })}</Huge>
      <Say className="!text-[26px] !font-extrabold !leading-[1.22] tracking-[-0.04em]">{r.goodsToStore > 0 ? (r.payHeld ? T("Take what comes back to the Bakhaar store. Then you get {money}.", { money: money(r.driverPay) }) : T("Take what comes back to the Bakhaar store.")) : T("You earned {money}", { money: money(r.driverPay) })}</Say>
    </Screen>
  );
}
