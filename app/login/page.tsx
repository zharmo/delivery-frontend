// app/login/page.tsx — sign in with the email and password from the office.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone } from "lucide-react";
import { ApiError, getToken, markPaused } from "@/lib/api";
import { login } from "@/lib/driver";
import { telHref } from "@/lib/format";
import { useOffice } from "@/lib/office";
import { Button, INPUT, InlineError } from "@/components/ui";
import LogoIcon from "@/components/LogoIcon";

export default function LoginPage() {
  const router = useRouter();
  const office = useOffice();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getToken()) router.replace("/dashboard");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Write your email and your password.");
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (err) {
      setBusy(false);
      const status = err instanceof ApiError ? err.status : -1;
      if (status === 403 && /suspend/i.test((err as ApiError).message)) {
        markPaused();
        return router.replace("/paused");
      }
      setError(status === 401 || status === 400 ? "The email or the password is not right." : err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-screen flex-col justify-center px-4 py-10 sm:px-6">
      <LogoIcon size={64} />
      <h1 className="mt-6 text-[48px] font-extrabold leading-[0.96] tracking-[-0.055em] max-[359px]:text-[40px]">Bakhaar Driver</h1>
      <div className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="mb-2 block text-[16px] font-bold">Email</label>
          <input id="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} className={INPUT} value={email} onChange={(e) => { setEmail(e.target.value); setError(null); }} />
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-[16px] font-bold">Password</label>
          <span className="flex items-center rounded-[18px] bg-surface-sunken focus-within:ring-2 focus-within:ring-brand">
            <input id="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} className="min-w-0 flex-1 bg-transparent px-[18px] py-4 text-[17px] font-semibold outline-none" value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="min-h-[56px] shrink-0 px-[18px] text-[16px] font-bold">{show ? "Hide" : "Show"}</button>
          </span>
        </div>
        <InlineError message={error} />
        <Button type="submit" loading={busy} className="w-full">Sign in</Button>
      </div>
      <div className="mt-8 text-center text-[17px] leading-relaxed text-ink-muted">Did you forget it? The office gives you a new one.
        {office.phone && <Button href={telHref(office.phone)} variant="secondary" size="md" icon={Phone} className="mt-3 w-full">Call the office</Button>}
      </div>
    </form>
  );
}
