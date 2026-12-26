// app/(app)/profile/password/page.tsx — a new password. Every other phone is signed out.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { changePassword, errorText } from "@/lib/driver";
import { BackBar, BottomBar, Button, INPUT, InlineError, Page } from "@/components/ui";

export default function PasswordPage() {
  const router = useRouter();
  const [now, setNow] = useState("");
  const [next, setNext] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!now) return setErr("Write the password you have now.");
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return setErr("The new one needs 8 characters or more, with letters and a number.");
    setErr(null);
    setBusy(true);
    try {
      await changePassword(now, next);
      setDone(true);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const field = (id: string, label: string, value: string, set: (v: string) => void, auto: string) => (
    <div><label htmlFor={id} className="mb-2 block text-[16px] font-bold">{label}</label><input id={id} type={show ? "text" : "password"} autoComplete={auto} autoCapitalize="none" spellCheck={false} maxLength={128} className={INPUT} value={value} onChange={(e) => { set(e.target.value); setErr(null); }} /></div>
  );

  if (done) return <><BackBar title="Password" href="/profile" /><Page bottom="none"><div className="rounded-[28px] bg-brand-light p-5"><p className="text-[32px] font-extrabold leading-none tracking-[-0.045em]">Your password is new</p><p className="mt-3 text-[17px] leading-snug">Every other phone is signed out. Tell it to nobody, also not to other drivers.</p></div><Button onClick={() => router.push("/profile")} className="w-full">OK</Button></Page></>;
  return (
    <form onSubmit={save} noValidate>
      <BackBar title="Change my password" href="/profile" />
      <Page bottom="bar">
        {field("now", "Password now", now, setNow, "current-password")}
        {field("next", "New password", next, setNext, "new-password")}
        <p className="text-[16px] leading-snug text-ink-muted">8 characters or more, with letters and a number.</p>
        <button type="button" onClick={() => setShow(!show)} className="min-h-[48px] self-start text-[17px] font-bold underline underline-offset-4">{show ? "Hide the passwords" : "Show the passwords"}</button>
        <InlineError message={err} />
      </Page>
      <BottomBar><Button type="submit" loading={busy} disabled={!now || !next} className="w-full">Save the new password</Button></BottomBar>
    </form>
  );
}
