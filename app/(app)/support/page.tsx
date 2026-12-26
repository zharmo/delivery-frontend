// app/(app)/support/page.tsx — help for a driver who is stuck.
"use client";

import { MessageCircle, Phone, Plus } from "lucide-react";
import { telHref } from "@/lib/format";
import { officeChat, useOffice } from "@/lib/office";
import { BackBar, Button, Label, Page } from "@/components/ui";

const HELP = [
  { q: "The customer wants to pay a different amount", a: "Don't take it. The app says how much. Did they give something back? Mark it in the app, then the amount changes." },
  { q: "The customer doesn't want something", a: "Press “I am with the customer” and mark it. If the item is right, they pay for the delivery. If the shop made a mistake, they pay nothing for it: take a photo. The items go to the Bakhaar store, not to the shop." },
  { q: "Nobody is there", a: "Call the customer first. Then press “I can't deliver it” and say why. Keep everything with you. You can try again, or the office gives a new time." },
  { q: "Do I earn when they refuse?", a: "Yes. You get your pay for the trip when the Bakhaar store has the refused items." },
  { q: "The return is not the right item", a: "Don't take it. Call the office before you leave the customer." },
  { q: "I pressed the wrong button", a: "When you collect, press “I don't have it” on the shop. After that, call the office." },
  { q: "There is no internet", a: "Stay with the customer and press the button again when the internet is back. What you marked stays on the phone." },
  { q: "The app doesn't ring", a: "Keep the app open, and turn the sound of the phone up. Look at Me, then Sound and news. A closed app can't ring." },
];

export default function SupportPage() {
  const office = useOffice();
  return (
    <>
      <BackBar title="Help" href="/profile" />
      <Page bottom="none">
        {office.phone || officeChat(office) ? (
          <div className="space-y-3 rounded-[28px] bg-accent-light p-5">
            <h2 className="mb-4 text-[32px] font-extrabold leading-none tracking-[-0.045em]">Ask the office</h2>
            {office.phone && <Button href={telHref(office.phone)} icon={Phone} className="w-full">Call {office.phone}</Button>}
            {officeChat(office) && <Button href={officeChat(office)} variant="white" icon={MessageCircle} className="w-full">WhatsApp</Button>}
          </div>
        ) : <p className="rounded-[28px] bg-surface-sunken p-5 text-[18px] font-bold leading-snug">The number of the office is not in the app yet. Use the number they gave you.</p>}
        <Label className="mt-4">Questions</Label>
        <div className="divide-y-2 divide-line-soft border-y-2 border-line-soft">
          {HELP.map((h) => (
            <details key={h.q} className="group">
              <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[18px] font-extrabold leading-snug [&::-webkit-details-marker]:hidden">{h.q}<Plus size={23} className="shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none" /></summary>
              <p className="pb-5 text-[17px] leading-relaxed text-ink-soft">{h.a}</p>
            </details>
          ))}
        </div>
      </Page>
    </>
  );
}
