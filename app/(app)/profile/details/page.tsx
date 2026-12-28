// app/(app)/profile/details/page.tsx — my phone and my vehicle. The name, the
// email and the city belong to the office.
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { errorText, getProfile, updateProfile, useAsync, VEHICLES } from "@/lib/driver";
import { T } from "@/lib/lang";
import { Back, Big, Huge, INPUT, Problem, Screen, Wait, Wrong } from "@/components/kit";

export default function DetailsPage() {
  const router = useRouter();
  const { data, error, reload } = useAsync(getProfile, []);
  const [form, setForm] = useState({ phone: "", vehicleType: "", vehicleNumber: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (data) setForm({ phone: data.phone ?? "", vehicleType: data.vehicleType ?? "", vehicleNumber: data.vehicleNumber ?? "" });
  }, [data]);
  if (error && !data) return <Problem text={error} again={reload} />;
  if (!data) return <Wait />;

  const set = (part: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...part }));
    setErr(null);
  };
  const changed = form.phone !== (data.phone ?? "") || form.vehicleType !== (data.vehicleType ?? "") || form.vehicleNumber !== (data.vehicleNumber ?? "");
  async function save() {
    if (form.phone.replace(/\D/g, "").length < 9) return setErr(T("Write your whole phone number."));
    setBusy(true);
    setErr(null);
    try {
      await updateProfile({ phone: form.phone.trim(), vehicleType: form.vehicleType, vehicleNumber: form.vehicleNumber.trim().toUpperCase() });
      router.push("/profile");
    } catch (e) {
      setErr(T(errorText(e)));
      setBusy(false);
    }
  }
  const label = "mb-2 mt-6 block text-[18px] font-bold";
  return (
    <Screen top={<Back href="/profile">{T("Me")}</Back>} foot={<><Wrong>{err}</Wrong><Big busy={busy} off={!changed} onClick={save}>{T("Save")}</Big></>}>
      <Huge max={46} className="mt-5">{T("My phone and vehicle")}</Huge>
      <label htmlFor="phone" className={label}>{T("Phone")}</label>
      <input id="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} className={INPUT} value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
      <p id="v" className={label}>{T("Vehicle")}</p>
      <div role="group" aria-labelledby="v" className="grid grid-cols-2 gap-2.5">{VEHICLES.map((v) => {
        const on = form.vehicleType === v.value;
        return <button key={v.value} type="button" aria-pressed={on} onClick={() => set({ vehicleType: v.value })} className={`flex min-h-[70px] items-center justify-between gap-2 rounded-[26px] px-4 text-left text-[19px] font-extrabold leading-tight ${on ? "bg-brand text-white" : "bg-surface-sunken"}`}><span className="min-w-0 break-words">{T(v.label)}</span>{on && <Check size={24} strokeWidth={3.4} className="shrink-0" />}</button>;
      })}</div>
      <label htmlFor="plate" className={label}>{T("Plate number")}</label>
      <input id="plate" maxLength={20} autoCapitalize="characters" className={INPUT} value={form.vehicleNumber} onChange={(e) => set({ vehicleNumber: e.target.value })} />
      <p className="mt-7 short:mt-3 break-words text-[17px] leading-relaxed">{T("Only the office can change these:")} <b>{[data.name, data.email, data.assignedLocation].filter(Boolean).join(", ")}</b></p>
    </Screen>
  );
}
