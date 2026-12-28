// lib/lang.tsx — the two languages of the driver app.
//
// Every text is written in English in the code and goes through T():
//   T("Go to the shop")            T("Bring {n} items", { n: 3 })
// The Somali words are in lib/somali.ts, one line for each text. A text that
// has no Somali line shows in English, so nothing is ever empty.
"use client";

import { Fragment, useEffect, useState } from "react";
import { SOMALI } from "@/lib/somali";

export type Lang = "so" | "en";
const KEY = "bakhaar_driver_lang";
const EVENT = "bakhaar-lang";
let lang: Lang = "so";

export const getLang = () => lang;

export function setLang(next: Lang) {
  lang = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function T(text: string, values: Record<string, string | number> = {}): string {
  const line = lang === "so" ? SOMALI[text] ?? text : text;
  return line.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}

/** Around the whole app: a new language draws everything again. */
export function LangRoot({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState<Lang>("so");
  useEffect(() => {
    try {
      if (window.localStorage.getItem(KEY) === "en") lang = "en";
    } catch {
      /* private mode */
    }
    const go = () => {
      setNow(lang);
      document.documentElement.lang = lang;
    };
    go();
    window.addEventListener(EVENT, go);
    return () => window.removeEventListener(EVENT, go);
  }, []);
  return <Fragment key={now}>{children}</Fragment>;
}
