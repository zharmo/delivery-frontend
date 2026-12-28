// app/(app)/store/page.tsx — what comes back goes to the Bakhaar store, not to the
// shop. The store takes it off this list; then the driver's pay is added.
"use client";

import { useAsync } from "@/lib/driver";
import { getMyStoreItems } from "@/lib/door";
import { useLiveRefresh } from "@/lib/live";
import { ago, money, telHref } from "@/lib/format";
import { useOffice } from "@/lib/office";
import { T } from "@/lib/lang";
import { Back, Big, Huge, Photo, Problem, Say, Screen, Wait } from "@/components/kit";

export default function StorePage() {
  const { data, error, reload, refresh } = useAsync(getMyStoreItems, []);
  useLiveRefresh(refresh);
  const office = useOffice();
  if (error && !data) return <Problem text={error} again={reload} />;
  if (!data) return <Wait />;
  const top = <Back href="/dashboard">{T("Work")}</Back>;
  if (!data.items.length) return <Screen tone="green" middle top={top} foot={<Big look="ink" href="/dashboard">{T("Next")}</Big>}><Huge max={66}>{T("The store has everything")}</Huge></Screen>;
  return (
    <Screen tone="peach" top={top} foot={office.phone ? <Big href={telHref(office.phone)} look="white">{T("Call the office")}</Big> : undefined}>
      <Huge max={54} className="mt-6 short:mt-3">{T("Take this to the Bakhaar store")}</Huge>
      <Say className="font-bold">{T("Not to the shop. The store takes it and presses the button for you.")}{data.payWaiting > 0 ? ` ${T("Then you get {money}.", { money: money(data.payWaiting) })}` : ""}</Say>
      <ul className="mt-7 short:mt-3 grid grid-cols-2 gap-x-3.5 gap-y-6">
        {data.items.map((it) => (
          <li key={it.id} className="min-w-0">
            <Photo src={it.product.imageUrl} name={it.product.name} className="h-[170px] w-full rounded-[28px] !bg-white" />
            <b className="mt-3 block break-words text-[19px] font-extrabold leading-tight tracking-[-0.03em]">{it.quantity > 1 ? `${it.quantity} × ` : ""}{it.product.name}</b>
            {it.product.variant && <span className="block break-words text-[17px] leading-snug">{it.product.variant}</span>}
            <span className={`block text-[17px] font-bold leading-snug ${it.overdue ? "text-danger" : ""}`}>{it.overdue ? T("Late: {when}", { when: ago(it.createdAt) }) : ago(it.createdAt)}</span>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
