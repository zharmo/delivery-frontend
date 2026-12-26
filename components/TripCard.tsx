// components/TripCard.tsx — one trip: what to do now, for whom, where, and the cash.
"use client";

import { ArrowRight } from "lucide-react";
import { nextStep, type Job } from "@/lib/jobs";
import { money } from "@/lib/format";
import { Button, Pill } from "@/components/ui";
import { placeOf } from "@/components/trip";

export default function TripCard({ job, big }: { job: Job; big?: boolean }) {
  const back = job.status === "CANCELLED" || (job.status === "FAILED" && !!job.mustReturn);
  const color = back || job.status === "FAILED" ? "bg-danger-light" : job.status === "ON_THE_WAY" ? "bg-brand-light" : "bg-accent-light";
  const cash = job.money.amountToCollect;
  const shops = job.shopNames ?? [];
  return (
    <article className={`rounded-[28px] p-5 ${color}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <b className="text-[16px] font-extrabold">{job.jobNumber}</b>
        {job.isIntercity && <Pill className="!bg-white">To {job.destinationCity ?? "another city"}</Pill>}
      </div>
      <h3 className={`mt-1.5 text-balance break-words font-extrabold leading-[1.05] tracking-[-0.04em] ${big ? "text-[34px] max-[359px]:text-[29px]" : "text-[27px]"}`}>{nextStep(job).label}</h3>
      <p className="mt-2.5 break-words text-[17px] font-bold leading-snug">{job.customer.name}</p>
      <p className="break-words text-[16px] leading-snug text-ink-soft">{placeOf(job.customer, job.destinationCity) || "No address, call the customer"}</p>
      {job.status === "ASSIGNED" && shops.length > 0 && <p className="mt-1.5 break-words text-[16px] leading-snug text-ink-soft">From {shops.join(", ")}</p>}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-5 gap-y-3.5">
        {back ? <span /> : cash > 0 ? (
          <span><span className="block text-[15px]">Take in cash</span><b className="block text-[34px] font-extrabold leading-none tracking-[-0.045em]">{money(cash)}</b></span>
        ) : <b className="py-1 text-[20px] font-extrabold tracking-[-0.03em]">Paid, take no money</b>}
        <Button href={`/jobs/${job.id}`} size="md" iconRight={ArrowRight} className="max-[359px]:w-full">Open</Button>
      </div>
    </article>
  );
}
