// app/paused/page.tsx — the office stopped this account for now.
"use client";

import { Phone } from "lucide-react";
import { clearPaused } from "@/lib/api";
import { logout } from "@/lib/driver";
import { telHref } from "@/lib/format";
import { officeChat, useOffice } from "@/lib/office";
import { T } from "@/lib/lang";
import { Big, Huge, Say, Screen, Small } from "@/components/kit";

export default function PausedPage() {
  const office = useOffice();
  const chat = officeChat(office);
  return (
    <Screen tone="night" middle foot={<div className="space-y-3">
      {office.phone && <Big href={telHref(office.phone)} look="orange" tall icon={<Phone size={34} className="shrink-0" />}>{T("Call the office")}</Big>}
      {chat && <Big href={chat} look="night">WhatsApp</Big>}
      <Small onClick={() => { clearPaused(); void logout(); }}>{T("Sign in again")}</Small>
    </div>}>
      <Huge max={66}>{T("The office stopped your account")}</Huge>
      <Say>{T("Only the office can start it again. The money you earned stays yours.")}</Say>
    </Screen>
  );
}
