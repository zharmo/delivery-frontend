// app/(app)/profile/password/page.tsx — a new password. Every other phone is signed out.
"use client";

import { useState } from "react";
import { changePassword, errorText } from "@/lib/driver";
import { T } from "@/lib/lang";
import { Back, Big, Huge, INPUT, Say, Screen, Small, Wrong } from "@/components/kit";

export default function PasswordPage() {
  const [now, setNow] = useState("");
  const [next, setNext] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!now) return setErr(T("Write the password you have now."));
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return setErr(T("The new one needs 8 or more letters and numbers."));
    setErr(null);
    setBusy(true);
    try {
      await changePassword(now, next);
      setDone(true);
    } catch (e) {
      setErr(T(errorText(e)));
    } finally {
      setBusy(false);
    }
  }
  if (done) return <Screen tone="green" middle foot={<Big look="ink" href="/profile">{T("Next")}</Big>}><Huge max={62}>{T("Your password is new")}</Huge><Say className="font-bold">{T("Tell it to nobody.")}</Say></Screen>;
  const field = (id: string, label: string, value: string, set: (v: string) => void, auto: string) => (
    <><label htmlFor={id} className="mb-2 mt-6 short:mt-3 block text-[18px] font-bold">{label}</label><input id={id} type={show ? "text" : "password"} autoComplete={auto} autoCapitalize="none" spellCheck={false} maxLength={128} className={INPUT} value={value} onChange={(e) => { set(e.target.value); setErr(null); }} /></>
  );
  return (
    <form onSubmit={save} noValidate>
      <Screen top={<Back href="/profile">{T("Me")}</Back>} foot={<><Wrong>{err}</Wrong><Big type="submit" busy={busy} off={!now || !next}>{T("Save")}</Big><Small onClick={() => setShow(!show)}>{show ? T("Hide the passwords") : T("Show the passwords")}</Small></>}>
        <Huge max={50} className="mt-5">{T("New password")}</Huge>
        {field("now", T("Password now"), now, setNow, "current-password")}
        {field("next", T("The new one"), next, setNext, "new-password")}
        <p className="mt-2.5 text-[17px] leading-snug">{T("8 or more, with letters and a number.")}</p>
      </Screen>
    </form>
  );
}
