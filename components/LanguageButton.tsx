// components/LanguageButton.tsx — Somali or English, saved on this phone.
"use client";

import { getLang, setLang, type Lang } from "@/lib/lang";

export default function LanguageButton({ dark }: { dark?: boolean }) {
  const now = getLang();
  return (
    <div role="group" aria-label="Luqadda / Language" className={`grid grid-cols-2 gap-1.5 rounded-[28px] p-1.5 ${dark ? "bg-[#1C513C]" : "bg-surface-sunken"}`}>
      {([["so", "Soomaali"], ["en", "English"]] as [Lang, string][]).map(([l, name]) => <button key={l} type="button" lang={l} aria-pressed={now === l} onClick={() => setLang(l)} className={`min-h-[56px] rounded-[23px] px-2 text-[19px] font-extrabold ${now === l ? "bg-white text-ink" : dark ? "text-white" : "text-ink"}`}>{name}</button>)}
    </div>
  );
}
