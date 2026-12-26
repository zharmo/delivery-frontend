// app/(app)/profile/details/page.tsx — the phone and the vehicle. The name,
// the email and the city belong to the office.
"use client";

import { useEffect, useState } from "react";
import { errorText, getProfile, updateProfile, useAsync, VEHICLES } from "@/lib/driver";
import { BackBar, BottomBar, Button, ChoiceRow, ErrorState, INPUT, InlineError, Label, Page, Row, Skeleton, useToast } from "@/components/ui";

export default function DetailsPage() {
  const { data, error, reload, setData } = useAsync(getProfile, []);
  const [form, setForm] = useState({ phone: "", vehicleType: "", vehicleNumber: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const toast = useToast();
  useEffect(() => {
    if (data) setForm({ phone: data.phone ?? "", vehicleType: data.vehicleType ?? "", vehicleNumber: data.vehicleNumber ?? "" });
  }, [data]);

  const set = (part: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...part }));
    setErr(null);
  };
  const changed = !!data && (form.phone !== (data.phone ?? "") || form.vehicleType !== (data.vehicleType ?? "") || form.vehicleNumber !== (data.vehicleNumber ?? ""));

  async function save() {
    if (form.phone.replace(/\D/g, "").length < 9) return setErr("Write your whole phone number.");
    setBusy(true);
    setErr(null);
    try {
      setData(await updateProfile({ phone: form.phone.trim(), vehicleType: form.vehicleType, vehicleNumber: form.vehicleNumber.trim().toUpperCase() }));
      toast.show("Saved");
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {toast.node}
      <BackBar title="My phone and vehicle" href="/profile" />
      <Page bottom="bar">
        {error && !data ? <ErrorState message={error} onRetry={reload} /> : !data ? <Skeleton rows={3} /> : (
          <>
            <div><label htmlFor="phone" className="mb-2 block text-[16px] font-bold">Phone</label><input id="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} className={INPUT} value={form.phone} onChange={(e) => set({ phone: e.target.value })} /><p className="mt-2 text-[16px] leading-snug text-ink-muted">Customers and shops call you on it.</p></div>
            <Label className="mt-3">Vehicle</Label>
            <div role="radiogroup" aria-label="Vehicle" className="space-y-2.5">{VEHICLES.map((v) => <ChoiceRow key={v.value} selected={form.vehicleType === v.value} onClick={() => set({ vehicleType: v.value })} title={v.label} sub={v.hint} />)}</div>
            <div><label htmlFor="plate" className="mb-2 block text-[16px] font-bold">Plate number</label><input id="plate" maxLength={20} autoCapitalize="characters" className={INPUT} value={form.vehicleNumber} onChange={(e) => set({ vehicleNumber: e.target.value })} /></div>
            <Label className="mt-3">From the office</Label>
            <div className="space-y-2.5"><Row label="Name" value={<span className="break-words">{data.name}</span>} /><p className="break-all text-[17px] leading-snug"><span className="text-ink-muted">Email </span><b className="font-extrabold">{data.email}</b></p><Row label="City" value={data.assignedLocation ?? "Not set"} /></div>
            <InlineError message={err} />
          </>
        )}
      </Page>
      <BottomBar><Button onClick={save} loading={busy} disabled={!changed} className="w-full">Save</Button></BottomBar>
    </>
  );
}
