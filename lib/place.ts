// lib/place.ts — an address in the way people say it: the landmark first.
import type { JobItem, JobStop } from "@/lib/jobs";
import { T } from "@/lib/lang";

type Where = { address: string | null; area?: string | null; district?: string | null; landmark?: string | null };

/** big = "Near Ambassador Hotel", small = "Jigjiga Yar, Hargeisa". */
export function placeLines(c: Where, city?: string | null) {
  const bits = [...new Set([...(c.address ?? "").split(","), c.area ?? c.district ?? "", city ?? ""].map((x) => x.trim()).filter((x) => x && !/^somaliland$/i.test(x)))];
  const near = c.landmark?.trim() || bits.find((x) => /^near\s/i.test(x)) || "";
  const mark = near.replace(/^near\s+/i, "");
  const rest = bits.filter((x) => x !== near && x.replace(/^near\s+/i, "") !== mark);
  if (mark) return { big: T("Near {place}", { place: mark }), small: rest.join(", ") };
  return { big: rest[0] ?? T("No address. Call them."), small: rest.slice(1).join(", ") };
}

export const itemSub = (it: JobItem) => [it.variantLabel, it.quantity > 1 ? T("{n} pieces", { n: it.quantity }) : T("1 piece")].filter(Boolean).join(", ");
export const piecesOf = (s: JobStop) => s.items.reduce((n, it) => n + it.quantity, 0);
