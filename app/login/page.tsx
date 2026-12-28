// app/login/page.tsx — sign in with the email and password from the office.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, getToken, markPaused } from "@/lib/api";
import { login } from "@/lib/driver";
import { telHref } from "@/lib/format";
import { useOffice } from "@/lib/office";
import { T } from "@/lib/lang";
import { Big, Huge, Screen, Wrong } from "@/components/kit";
import LanguageButton from "@/components/LanguageButton";
import LogoIcon from "@/components/LogoIcon";

const FIELD = "min-w-0 flex-1 bg-transparent px-5 py-4 text-[20px] font-bold text-ink outline-none";
const BOX = "flex items-center rounded-[22px] bg-white focus-within:ring-4 focus-within:ring-accent";

export default function LoginPage() {
  const router = useRouter();
  const office = useOffice();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (getToken()) router.replace("/dashboard");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return setErr(T("Write your email and your password."));
    setErr(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (e) {
      setBusy(false);
      const status = e instanceof ApiError ? e.status : -1;
      if (status === 403 && /suspend/i.test((e as ApiError).message)) {
        markPaused();
        return router.replace("/paused");
      }
      setErr(T(status === 401 || status === 400 ? "The email or the password is not right." : e instanceof ApiError ? e.message : "Something went wrong. Try again."));
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <Screen tone="night" foot={<><Wrong>{err}</Wrong><Big type="submit" look="orange" busy={busy}>{T("Sign in")}</Big>
        {office.phone ? <a href={telHref(office.phone)} className="mt-1 flex min-h-[52px] items-center justify-center px-3 py-2 text-center text-[18px] font-bold leading-tight">{T("No password? Call the office")}</a> : <p className="mt-1 flex min-h-[52px] items-center justify-center px-3 py-2 text-center text-[18px] font-bold leading-tight">{T("No password? Ask the office")}</p>}</>}>
        <div className="mt-3 flex items-center justify-between gap-4"><LogoIcon size={56} /><div className="w-[220px] max-w-[70%]"><LanguageButton dark /></div></div>
        <Huge max={62} className="mt-9 short:mt-3">{T("Hello, driver")}</Huge>
        <label htmlFor="email" className="mb-2 mt-9 short:mt-3 block text-[18px] font-bold">{T("Email")}</label>
        <span className={BOX}><input id="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className={FIELD} value={email} onChange={(e) => { setEmail(e.target.value); setErr(null); }} /></span>
        <label htmlFor="password" className="mb-2 mt-5 block text-[18px] font-bold">{T("Password")}</label>
        <span className={BOX}><input id="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} className={FIELD} value={password} onChange={(e) => { setPassword(e.target.value); setErr(null); }} /><button type="button" onClick={() => setShow(!show)} className="min-h-[60px] shrink-0 px-5 text-[18px] font-extrabold text-ink">{show ? T("Hide") : T("Show")}</button></span>
      </Screen>
    </form>
  );
}
