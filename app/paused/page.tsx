// app/paused/page.tsx — the office stopped this account for now.
"use client";

import { MessageCircle, Phone } from "lucide-react";
import { clearPaused } from "@/lib/api";
import { logout } from "@/lib/driver";
import { telHref } from "@/lib/format";
import { officeChat, useOffice } from "@/lib/office";
import { Button, TextButton } from "@/components/ui";
import LogoIcon from "@/components/LogoIcon";

export default function PausedPage() {
  const office = useOffice();
  return (
    <main className="flex min-h-screen flex-col justify-center px-4 py-10 sm:px-6">
      <LogoIcon size={64} />
      <h1 className="mt-6 text-balance text-[46px] font-extrabold leading-[0.98] tracking-[-0.055em] max-[359px]:text-[38px]">Your account is paused</h1>
      <p className="mt-4 text-[18px] leading-relaxed text-ink-muted">Only the office can start it again. The money you earned stays yours. The cash you hold still goes to the office.</p>
      <div className="mt-8 space-y-3">
        {office.phone && <Button href={telHref(office.phone)} icon={Phone} className="w-full">Call the office</Button>}
        {officeChat(office) && <Button href={officeChat(office)} variant="secondary" icon={MessageCircle} className="w-full">WhatsApp</Button>}
        <TextButton onClick={() => { clearPaused(); void logout(); }}>Sign in again</TextButton>
      </div>
    </main>
  );
}
