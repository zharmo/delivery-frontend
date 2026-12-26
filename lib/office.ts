// lib/office.ts
//
// How to reach the Bakhaar office: the phone and WhatsApp written in the
// admin (Settings → General). NEXT_PUBLIC_SUPPORT_PHONE / _WHATSAPP in
// .env.local are used only while the admin has none. No number is ever made up.
"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";

export interface Office {
  phone: string;
  whatsapp: string;
}

const ENV: Office = {
  phone: process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || "",
  whatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim() || "",
};
const KEY = "bakhaar_delivery_office";
let known: Office | null = null;

/** "063 441 2345" → "252634412345" */
const world = (n: string) => {
  const d = n.replace(/\D/g, "").replace(/^00/, "");
  return !d ? "" : d.startsWith("252") || n.trim().startsWith("+") ? d : `252${d.replace(/^0/, "")}`;
};
export const officeChat = (o: Office) => (o.whatsapp ? `https://wa.me/${world(o.whatsapp)}` : "");

export function useOffice(): Office {
  const [office, setOffice] = useState<Office>(known ?? ENV);
  useEffect(() => {
    if (known) return;
    // The last known number also works without internet: that is when it is needed most.
    try {
      const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Office | null;
      if (saved) setOffice(saved);
    } catch {
      /* ignore */
    }
    fetch(`${API_BASE}/site-info`)
      .then((r) => r.json())
      .then((j: { data?: { phone?: string | null; whatsapp?: string | null } }) => {
        if (!j.data) return;
        known = { phone: j.data.phone || ENV.phone, whatsapp: j.data.whatsapp || ENV.whatsapp };
        setOffice(known);
        window.localStorage.setItem(KEY, JSON.stringify(known));
      })
      .catch(() => undefined);
  }, []);
  return office;
}
