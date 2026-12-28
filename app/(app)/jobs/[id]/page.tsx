// app/(app)/jobs/[id]/page.tsx — one trip, one screen at a time:
//   new trip → go to the shop → check the bag (for each shop)
//   → go to the customer → (the door: handover/page.tsx)
//   can't deliver → try again, or take each bag back to its shop
"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, Phone } from "lucide-react";
import { errorText, useAsync } from "@/lib/driver";
import { collectStop, failJob, getJob, returnJob, startJob, uncollectStop, JOB_FAILURE_REASONS, type JobDetail, type JobStop } from "@/lib/jobs";
import { getEarnings } from "@/lib/pickups";
import { dropDraft, seeTrip, tripSeen, useDraft } from "@/lib/draft";
import { useLiveRefresh } from "@/lib/live";
import { cash, dateTime, firstName, longDateTime, money, telHref } from "@/lib/format";
import { itemSub, piecesOf, placeLines } from "@/lib/place";
import { T } from "@/lib/lang";
import { Back, Big, CallMap, Choice, Help, Huge, INPUT, Kicker, Photo, Problem, Road, Say, Screen, Small, Tiles, Wait, Wrong } from "@/components/kit";

export default function TripPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: job, error, reload, refresh, setData } = useAsync(() => getJob(id), [id]);
  useLiveRefresh(refresh);
  const [seen, setSeen] = useState(() => (typeof window === "undefined" ? true : tripSeen(id)));
  const [help, setHelp] = useState(false);
  const [back, setBack] = useDraft(`bakhaar_back_${id}`, { on: false, given: [] as string[] });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setErr(T(errorText(e)));
      return false;
    } finally {
      // Look again also after an error: it may be written although the answer got lost.
      await getJob(id).then(setData).catch(() => undefined);
      setBusy(false);
    }
  }

  const toStore = !!job?.door && job.door.goodsWithDriver > 0;
  useEffect(() => {
    if (job?.status === "CANCELLED" && toStore) router.replace("/store");
  }, [job?.status, toStore, router]);

  if (error && !job) return <Problem text={error} again={reload} foot={<Small onClick={() => router.push("/dashboard")}>{T("Work")}</Small>} />;
  if (!job) return <Wait />;

  const p: ViewProps = { job, busy, err, act, onHelp: () => setHelp(true) };
  const collected = job.stops.filter((s) => s.status === "COLLECTED");

  if (help) return (
    <Help onClose={() => setHelp(false)} more={job.status === "ASSIGNED" && collected.map((s) => (
      <Big key={s.id} look="white" busy={busy} onClick={async () => { await act(() => uncollectStop(job.id, s.id)); setHelp(false); }}>{T("I don't have the bag of {shop}", { shop: s.shop.name })}</Big>
    ))} />
  );
  if (job.status === "ASSIGNED") return seen ? <Collect {...p} /> : <NewTrip job={job} onGo={() => { seeTrip(id); setSeen(true); }} />;
  if (job.status === "ON_THE_WAY") return <ToCustomer {...p} />;
  if (job.status === "FAILED" || (job.status === "CANCELLED" && !job.door)) {
    return job.mustReturn || job.status === "CANCELLED" || back.on
      ? <BackToShops {...p} given={back.given} give={(s) => setBack((b) => ({ ...b, given: [...b.given, s] }))} undo={() => setBack((b) => ({ ...b, given: b.given.slice(0, -1) }))} onStop={job.status === "FAILED" && !job.mustReturn ? () => setBack({ on: false, given: [] }) : undefined} />
      : <TryAgain {...p} onReturn={() => setBack({ on: true, given: [] })} />;
  }
  return toStore && job.status === "CANCELLED" ? <Wait /> : <Finished job={job} />;
}

interface ViewProps {
  job: JobDetail;
  busy: boolean;
  err: string | null;
  act: (fn: () => Promise<unknown>) => Promise<boolean>;
  onHelp: () => void;
}
const live = (job: JobDetail) => job.stops.filter((s) => s.status !== "MOVED");

/* ── a new trip ─────────────────────────────────────────────────────── */

function NewTrip({ job, onGo }: { job: JobDetail; onGo: () => void }) {
  const { data: pay } = useAsync(getEarnings, []);
  const earn = pay ? Math.round(job.money.deliveryFee * pay.payPercent) / 100 : 0;
  const to = placeLines(job.customer, job.destinationCity);
  const rows = [...live(job).map((s) => ({ key: s.id, a: s.shop.name, b: s.shop.location ?? "", end: false })), { key: "to", a: firstName(job.customer.name), b: to.big, end: true }];
  return (
    <Screen tone="orange" top={<Back href="/dashboard">{job.jobNumber}</Back>} foot={<>
      {earn > 0 && <p className="mb-4 flex items-baseline justify-between gap-3 text-[20px] font-bold"><span>{T("You earn")}</span><b className="text-[44px] font-extrabold leading-none tracking-[-0.05em]">{money(earn)}</b></p>}
      <Big look="ink" onClick={onGo}>{T("Let's go")}</Big>
    </>}>
      <Huge max={74} className="mt-6 short:mt-3">{T("New trip")}</Huge>
      <ol className="mt-9 short:mt-3">
        {rows.map((r) => (
          <li key={r.key} className={`relative flex gap-4 ${r.end ? "" : "pb-6"}`}>
            {!r.end && <span className="absolute bottom-0 left-[13px] top-8 w-1.5 bg-ink" />}
            <span className={`relative h-8 w-8 shrink-0 rounded-full border-[6px] border-ink ${r.end ? "bg-white" : "bg-ink"}`} />
            <span className="min-w-0"><b className="block break-words text-[24px] font-extrabold leading-tight tracking-[-0.035em]">{r.a}</b><span className="block break-words text-[18px] font-bold leading-snug">{r.b}</span></span>
          </li>
        ))}
      </ol>
      {job.isIntercity && <Say className="font-bold">{T("This trip goes to {city}.", { city: job.destinationCity ?? T("another city") })}</Say>}
    </Screen>
  );
}

/* ── the shops, one after the other ─────────────────────────────────── */

function Collect({ job, busy, err, act, onHelp }: ViewProps) {
  const [mine, setMine] = useDraft(`bakhaar_collect_${job.id}`, { first: "", at: "", ticks: [] as string[] });
  const stops = live(job);
  const left = stops.filter((s) => s.status !== "COLLECTED");
  const ready = left.filter((s) => s.status !== "WAITING");
  const s = ready.find((x) => x.id === mine.first) ?? ready[0] ?? left[0];
  const road = <Road now={stops.length - left.length} stops={stops.length + 1} onHelp={onHelp} />;

  if (!s) return (
    <Screen tone="mint" middle top={road} foot={<><Wrong>{err}</Wrong><Big busy={busy} onClick={() => act(() => startJob(job.id))}>{T("Go to {name}", { name: firstName(job.customer.name) })}</Big></>}>
      <Huge max={66}>{T("You have everything")}</Huge>
    </Screen>
  );

  if (s.status === "WAITING") return (
    <Screen top={road} foot={<CallMap phone={s.shop.phone} place={[s.shop.name, s.shop.location]} />}>
      <Kicker className="mt-9 short:mt-3">{s.shop.name}</Kicker>
      <Huge>{T("The shop is still packing")}</Huge>
      <Say>{T("This screen changes when it is ready.")}</Say>
    </Screen>
  );

  if (mine.at === s.id) {
    const need = s.items.filter((it) => !mine.ticks.includes(it.id)).length;
    const take = async () => {
      const last = left.length === 1;
      const ok = await act(async () => {
        await collectStop(job.id, s.id, true);
        // The last bag: the trip starts, and the customer hears that the driver is coming.
        if (last) await startJob(job.id);
      });
      if (ok) {
        window.scrollTo({ top: 0 });
        if (last) dropDraft(`bakhaar_collect_${job.id}`);
      }
    };
    return (
      <Screen top={road} foot={<>
        <Wrong>{err}</Wrong>
        <Big off={need > 0} busy={busy} onClick={take}>{need > 0 ? T("Touch {n} more", { n: need }) : T("I have the bag")}</Big>
        <Small onClick={onHelp}>{T("Something is missing")}</Small>
      </>}>
        <Huge max={46} className="mt-7 short:mt-3">{T("Is everything in the bag?")}</Huge>
        <Say>{T("Touch each item when you see it.")}</Say>
        <Tiles items={s.items.map((it) => ({ id: it.id, name: it.productName, sub: itemSub(it), image: it.imageUrl }))} on={(x) => mine.ticks.includes(x)} onTap={(x) => setMine((m) => ({ ...m, ticks: m.ticks.includes(x) ? m.ticks.filter((y) => y !== x) : [...m.ticks, x] }))} />
      </Screen>
    );
  }

  const other = ready.find((x) => x.id !== s.id);
  const n = piecesOf(s);
  return (
    <Screen top={road} foot={<>
      <Wrong>{err}</Wrong>
      <CallMap phone={s.shop.phone} place={[s.shop.name, s.shop.location]} />
      <Big onClick={() => { setMine((m) => ({ ...m, at: s.id })); window.scrollTo({ top: 0 }); }}>{T("I am at the shop")}</Big>
      {other && <Small onClick={() => setMine((m) => ({ ...m, first: other.id }))}>{T("Go to {shop} first", { shop: other.shop.name })}</Small>}
    </>}>
      <Kicker className="mt-9 short:mt-3">{T("Go to the shop")}</Kicker>
      <Huge>{s.shop.name}</Huge>
      <Say className="!text-[24px] font-bold">{s.shop.location ?? T("No address. Call them.")}</Say>
      <p className="mb-3 mt-7 short:mt-3 text-[18px] font-bold">{n === 1 ? T("Collect 1 item") : T("Collect {n} items", { n })}</p>
      <div className="flex flex-wrap gap-2.5">{s.items.slice(0, 4).map((it) => <Photo key={it.id} src={it.imageUrl} name={it.productName} className="h-[78px] w-[78px] rounded-[22px]" />)}{s.items.length > 4 && <span className="flex h-[78px] w-[78px] items-center justify-center rounded-[22px] bg-surface-sunken text-[22px] font-extrabold">+{s.items.length - 4}</span>}</div>
    </Screen>
  );
}

/* ── the customer ───────────────────────────────────────────────────── */

function ToCustomer(p: ViewProps) {
  const { job, onHelp } = p;
  const router = useRouter();
  const [cant, setCant] = useState(false);
  if (cant) return <CantDeliver {...p} onClose={() => setCant(false)} />;
  const c = job.customer;
  const name = firstName(c.name);
  const w = placeLines(c, job.destinationCity);
  const n = live(job).length;
  const take = job.money.amountToCollect;
  return (
    <Screen tone="mint" top={<Road now={n} stops={n + 1} onHelp={onHelp} />} foot={<>
      <CallMap look="white" phone={c.phone} place={[c.address, c.area ?? c.district, c.landmark, job.destinationCity]} />
      <Big onClick={() => router.push(`/jobs/${job.id}/handover`)}>{T("I am with {name}", { name })}</Big>
      <Small onClick={() => setCant(true)}>{T("I can't deliver it")}</Small>
    </>}>
      <Kicker className="mt-9 short:mt-3">{T("Bring it to")}</Kicker>
      <Huge max={84}>{name}</Huge>
      <p className="mt-3 select-text break-words text-[24px] font-extrabold leading-tight tracking-[-0.03em]">{w.big}</p>
      {w.small && <p className="mt-1 select-text break-words text-[19px] leading-snug">{w.small}</p>}
      {c.notes && <p className="mt-4 break-words rounded-[24px] bg-accent-soft px-5 py-4 text-[19px] font-bold leading-snug">{c.notes}</p>}
      <p className="mt-6 short:mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[28px] bg-white px-5 py-4 text-[19px] font-bold">{take > 0 ? <><span>{T("Take in cash")}</span><b className="text-[38px] font-extrabold leading-none tracking-[-0.05em]">{cash(take)}</b></> : T("Everything is paid. Take no money.")}</p>
    </Screen>
  );
}

function CantDeliver({ job, busy, err, act, onClose }: ViewProps & { onClose: () => void }) {
  const [why, setWhy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const name = firstName(job.customer.name);
  const reason = JOB_FAILURE_REASONS.find((r) => r.value === why);
  const last = Math.max(1, job.attemptCount) >= (job.proofRules?.maxAttempts ?? 2);
  if (!reason) return (
    <Screen top={<Back onClick={onClose}>{name}</Back>} foot={job.customer.phone ? <Big look="mint" href={telHref(job.customer.phone)} icon={<Phone size={27} className="shrink-0" />}>{T("Call {name} again", { name })}</Big> : undefined}>
      <Huge max={48} className="mb-6 mt-6 short:mt-3">{T("What happened?")}</Huge>
      <div className="space-y-2.5">{JOB_FAILURE_REASONS.map((r) => <Choice key={r.value} onClick={() => setWhy(r.value)}>{T(r.label)}</Choice>)}</div>
    </Screen>
  );
  const other = reason.value === "other";
  return (
    <Screen tone={last ? "peach" : "white"} top={<Back onClick={() => setWhy(null)}>{name}</Back>} foot={<><Wrong>{err}</Wrong><Big busy={busy} off={other && !note.trim()} onClick={() => act(() => failJob(job.id, { reason: reason.value, notes: note.trim() || undefined }))}>{T("Tell the office")}</Big></>}>
      <Huge max={58} className="mt-8 short:mt-3">{T(reason.label)}</Huge>
      {other && <><label htmlFor="note" className="mb-2 mt-6 short:mt-3 block text-[18px] font-bold">{T("Write what happened")}</label><textarea id="note" rows={4} maxLength={500} className={`${INPUT} resize-none`} value={note} onChange={(e) => setNote(e.target.value)} /></>}
      <Say className="font-bold">{last ? T("This was the last try. Next you take everything back to the shops.") : T("Keep the bag with you. You can try one more time.")}</Say>
    </Screen>
  );
}

function TryAgain({ job, busy, err, act, onHelp, onReturn }: ViewProps & { onReturn: () => void }) {
  const c = job.customer;
  const n = live(job).length;
  return (
    <Screen tone="peach" top={<Road now={n} stops={n + 1} onHelp={onHelp} />} foot={<>
      <Wrong>{err}</Wrong>
      <CallMap look="white" phone={c.phone} place={[c.address, c.area ?? c.district, c.landmark, job.destinationCity]} />
      <Big busy={busy} onClick={() => act(() => startJob(job.id))}>{T("I try again now")}</Big>
      <Small onClick={onReturn}>{T("Take it back to the shops")}</Small>
    </>}>
      <Kicker className="mt-9 short:mt-3">{c.name}</Kicker>
      {job.retryAt ? <><Huge max={52}>{longDateTime(job.retryAt)}</Huge><Say className="font-bold">{T("The office made this new time. Keep the bag with you.")}</Say></> : <><Huge max={62}>{T("Keep the bag with you")}</Huge><Say>{T("Call first. Try again when they are ready. The office knows.")}</Say></>}
    </Screen>
  );
}

/* ── back to the shops, one after the other ─────────────────────────── */

function BackToShops({ job, busy, err, act, onHelp, given, give, undo, onStop }: ViewProps & { given: string[]; give: (id: string) => void; undo: () => void; onStop?: () => void }) {
  const stops = live(job).filter((s) => s.status !== "DELIVERED");
  const s: JobStop | undefined = stops.find((x) => !given.includes(x.id));
  const done = stops.filter((x) => given.includes(x.id)).length;
  if (!s) return (
    <Screen tone="mint" middle foot={<><Wrong>{err}</Wrong><Big busy={busy} onClick={async () => { if (await act(() => returnJob(job.id, { notes: `Returned to ${stops.map((x) => x.shop.name).join(", ")}` }))) dropDraft(`bakhaar_back_${job.id}`); }}>{T("Finish")}</Big><Small onClick={undo}>{T("No, not yet")}</Small></>}>
      <Huge max={62}>{T("Every shop has its bag")}</Huge>
    </Screen>
  );
  return (
    <Screen tone="peach" top={<Road now={done} stops={stops.length} onHelp={onHelp} />} foot={<>
      <CallMap look="white" phone={s.shop.phone} place={[s.shop.name, s.shop.location]} />
      <Big onClick={() => give(s.id)}>{T("The shop has it")}</Big>
      {onStop && done === 0 && <Small onClick={onStop}>{T("No, I try again")}</Small>}
    </>}>
      <Kicker className="mt-9 short:mt-3">{T("Take the bag back to")}</Kicker>
      <Huge>{s.shop.name}</Huge>
      <Say className="!text-[24px] font-bold">{s.shop.location ?? T("No address. Call them.")}</Say>
      <ul className="mt-6 short:mt-3 space-y-3">{s.items.map((it) => <li key={it.id} className="flex items-center gap-3.5"><Photo src={it.imageUrl} name={it.productName} className="h-16 w-16 shrink-0 rounded-[18px]" /><span className="min-w-0"><b className="block break-words text-[19px] font-extrabold leading-tight">{it.productName}</b><span className="text-[17px]">{itemSub(it)}</span></span></li>)}</ul>
      {!!job.refusal?.feeCollected && <Say className="font-bold">{T("You took {money} for the delivery. Give it to the office with your cash.", { money: money(job.refusal.feeCollected) })}</Say>}
    </Screen>
  );
}

/* ── finished, to look at later ─────────────────────────────────────── */

function Finished({ job }: { job: JobDetail }) {
  const ok = job.status === "DELIVERED";
  const goods = job.door?.goodsWithDriver ?? 0;
  const pay = job.driverPay ?? 0;
  return (
    <Screen tone={ok ? "green" : "white"} middle top={<Back href="/dashboard">{job.jobNumber}</Back>} foot={goods > 0 ? <Big look={ok ? "ink" : "dark"} href="/store">{T("See what goes to the store")}</Big> : <Big look={ok ? "ink" : "dark"} href="/dashboard">{T("Next")}</Big>}>
      {ok && <span aria-hidden="true" className="mb-7 flex h-[116px] w-[116px] items-center justify-center rounded-full bg-brand text-white"><Check size={68} strokeWidth={3.4} /></span>}
      <Huge max={74}>{ok ? T("Delivered") : T("It went back")}</Huge>
      <Say className="font-bold">{job.customer.name}, {dateTime(job.timestamps.deliveredAt ?? job.timestamps.returnedAt ?? job.timestamps.cancelledAt)}</Say>
      {pay > 0 ? <Say className="!text-[27px] !font-extrabold tracking-[-0.04em]">{T("You earned {money}", { money: money(pay) })}</Say> : (job.door?.payWaiting ?? 0) > 0 && <Say className="!text-[23px] !font-extrabold">{T("Take what comes back to the Bakhaar store. Then you get {money}.", { money: money(job.door!.payWaiting) })}</Say>}
    </Screen>
  );
}
