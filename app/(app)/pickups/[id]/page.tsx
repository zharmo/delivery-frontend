// app/(app)/pickups/[id]/page.tsx — a return: collect it from the customer, give it to the shop.
"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Phone } from "lucide-react";
import { errorText, useAsync } from "@/lib/driver";
import { getPickup, handedToShop, pickedUp, pickupFailed, PICKUP_FAIL_REASONS } from "@/lib/pickups";
import { useDraft } from "@/lib/draft";
import { useLiveRefresh } from "@/lib/live";
import { firstName, money, telHref } from "@/lib/format";
import { placeLines } from "@/lib/place";
import { T } from "@/lib/lang";
import { Back, Big, CallMap, Choice, Help, Huge, Kicker, Photo, Problem, Road, Say, Screen, Small, Tiles, Wait, Wrong } from "@/components/kit";

export default function ReturnPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: p, error, reload, refresh, setData } = useAsync(() => getPickup(id), [id]);
  useLiveRefresh(refresh);
  const [mine, setMine] = useDraft(`bakhaar_return_${id}`, { at: false, ticks: [] as string[] });
  const [cant, setCant] = useState(false);
  const [help, setHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (error && !p) return <Problem text={error} again={reload} foot={<Small onClick={() => router.push("/dashboard")}>{T("Work")}</Small>} />;
  if (!p) return <Wait />;

  async function act(fn: () => Promise<unknown>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      setCant(false);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setErr(T(errorText(e)));
    } finally {
      await getPickup(id).then(setData).catch(() => undefined);
      setBusy(false);
    }
  }

  const name = firstName(p.customer.name);
  const w = placeLines(p.customer, p.customer.city);
  const things = p.items.map((it) => ({ id: it.id, name: it.name, sub: [it.variant, it.quantity > 1 ? T("{n} pieces", { n: it.quantity }) : T("1 piece")].filter(Boolean).join(", "), image: it.imageUrl }));
  const pay = p.payOnDone ?? p.driverPay;

  if (help) return <Help onClose={() => setHelp(false)} />;

  if (p.status === "DELIVERED") return (
    <Screen tone="green" middle foot={<Big look="ink" href="/dashboard">{T("Next")}</Big>}>
      <span aria-hidden="true" className="mb-7 flex h-[124px] w-[124px] items-center justify-center rounded-full bg-brand text-white"><Check size={72} strokeWidth={3.4} /></span>
      <Huge max={74}>{T("The shop has it")}</Huge>
      <Say className="!text-[27px] !font-extrabold tracking-[-0.04em]">{T("You earned {money}", { money: money(p.driverPay) })}</Say>
    </Screen>
  );
  if (p.status === "CANCELLED" || p.status === "UNASSIGNED") return (
    <Screen middle foot={<Big href="/dashboard">{T("Next")}</Big>}><Huge max={62}>{T("The office stopped this return")}</Huge><Say>{T("There is nothing to do.")}</Say></Screen>
  );

  if (p.status === "PICKED_UP") return (
    <Screen tone="mint" top={<Road now={1} stops={2} onHelp={() => setHelp(true)} />} foot={<>
      <Wrong>{err}</Wrong>
      <CallMap look="white" phone={p.shop.phone} place={[p.shop.name, p.shop.location]} />
      <Big busy={busy} onClick={() => act(() => handedToShop(p.id))}>{T("The shop has it")}</Big>
    </>}>
      <Kicker className="mt-9 short:mt-3">{T("Give it to")}</Kicker>
      <Huge>{p.shop.name}</Huge>
      <Say className="!text-[24px] font-bold">{p.shop.location ?? T("No address. Call them.")}</Say>
      <div className="mt-6 short:mt-3 flex flex-wrap gap-2.5">{things.slice(0, 4).map((it) => <Photo key={it.id} src={it.image} name={it.name} className="h-[78px] w-[78px] rounded-[22px]" />)}</div>
    </Screen>
  );

  if (cant) return (
    <Screen top={<Back onClick={() => setCant(false)}>{name}</Back>} foot={<><Wrong>{err}</Wrong>{p.customer.phone && <Big look="mint" href={telHref(p.customer.phone)} icon={<Phone size={27} className="shrink-0" />}>{T("Call {name} again", { name })}</Big>}</>}>
      <Huge max={48} className="mb-6 mt-6 short:mt-3">{T("What happened?")}</Huge>
      <div className={`space-y-2.5 ${busy ? "pointer-events-none opacity-50" : ""}`}>{PICKUP_FAIL_REASONS.map((r) => <Choice key={r.value} onClick={() => act(() => pickupFailed(p.id, r.value))}>{T(r.label)}</Choice>)}</div>
    </Screen>
  );

  if (mine.at) {
    const need = things.filter((x) => !mine.ticks.includes(x.id)).length;
    return (
      <Screen top={<Back onClick={() => setMine((m) => ({ ...m, at: false }))}>{T("With {name}", { name })}</Back>} foot={<>
        <Wrong>{err}</Wrong>
        <Big off={need > 0} busy={busy} onClick={() => act(() => pickedUp(p.id))}>{need > 0 ? T("Touch {n} more", { n: need }) : T("I have it")}</Big>
        <Small onClick={() => setHelp(true)}>{T("It is not right")}</Small>
      </>}>
        <Huge max={46} className="mt-6 short:mt-3">{T("Is it the right item?")}</Huge>
        <Say>{T("Touch it when it is right and nothing is missing.")}</Say>
        <Tiles items={things} on={(x) => mine.ticks.includes(x)} onTap={(x) => setMine((m) => ({ ...m, ticks: m.ticks.includes(x) ? m.ticks.filter((y) => y !== x) : [...m.ticks, x] }))} />
        <p className="mt-6 short:mt-3 break-words rounded-[24px] bg-surface-sunken px-5 py-4 text-[18px] leading-snug"><b className="font-extrabold">{T(p.reasonLabel)}</b>{p.customerNote ? `. ${p.customerNote}` : ""}</p>
      </Screen>
    );
  }

  return (
    <Screen tone={p.status === "FAILED" ? "peach" : "white"} top={<Road now={0} stops={2} onHelp={() => setHelp(true)} />} foot={<>
      <CallMap look={p.status === "FAILED" ? "white" : "grey"} phone={p.customer.phone} place={[p.customer.address, p.customer.area, p.customer.landmark, p.customer.city]} />
      <Big onClick={() => { setMine((m) => ({ ...m, at: true })); window.scrollTo({ top: 0 }); }}>{T("I am with {name}", { name })}</Big>
      {p.status === "ASSIGNED" && <Small onClick={() => { setErr(null); setCant(true); }}>{T("I can't collect it")}</Small>}
    </>}>
      <Kicker className="mt-9 short:mt-3">{p.status === "FAILED" ? T("Try again. Collect a return from") : T("Collect a return from")}</Kicker>
      <Huge max={78}>{name}</Huge>
      <p className="mt-3 select-text break-words text-[24px] font-extrabold leading-tight tracking-[-0.03em]">{w.big}</p>
      {w.small && <p className="mt-1 select-text break-words text-[19px] leading-snug">{w.small}</p>}
      <div className="mt-6 short:mt-3 flex flex-wrap items-center gap-2.5">{things.slice(0, 4).map((it) => <Photo key={it.id} src={it.image} name={it.name} className="h-[78px] w-[78px] rounded-[22px]" />)}</div>
      {!!pay && <Say className="font-bold">{T("You earn {money}", { money: money(pay) })}</Say>}
    </Screen>
  );
}
