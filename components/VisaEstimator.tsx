"use client";

import { useState } from "react";

function addDays(iso: string, days: number): Date {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function fmt(d: Date): string {
  return d.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * "I applied on X" card. Projects the current percentiles forward from the
 * user's lodgement date. Estimates only: published times describe recently
 * decided applications, not a guarantee.
 */
export default function VisaEstimator({
  p50,
  p90,
  streamName,
}: {
  p50: number;
  p90: number;
  streamName: string | null;
}) {
  const [applied, setApplied] = useState("");

  const d50 = applied ? addDays(applied, p50) : null;
  const d90 = applied ? addDays(applied, p90) : null;
  const mostlyDecided = d90 !== null && d90 < new Date();

  return (
    <section
      aria-labelledby="estimator"
      className="relative overflow-hidden rounded-[22px] bg-side p-5 text-side-fg shadow-[0_18px_40px_-18px_rgba(24,58,44,0.6)] sm:p-6"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/thiings/passport.webp"
        alt=""
        width={120}
        height={120}
        className="pointer-events-none absolute -right-1.5 -bottom-2.5 size-[120px] -rotate-12 object-contain opacity-95"
      />
      <h2 id="estimator" className="font-display text-[22px] font-semibold tracking-tight">
        Estimate your decision date
      </h2>
      <label htmlFor="applied-on" className="mt-4 block text-[13px] text-side-muted">
        When did you apply{streamName ? ` (${streamName} stream)` : ""}?
      </label>
      <input
        id="applied-on"
        type="date"
        value={applied}
        max={new Date().toISOString().slice(0, 10)}
        onChange={(e) => setApplied(e.target.value)}
        className="mt-2 h-11 rounded-xl bg-surface px-3.5 text-[15px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-gold"
      />

      <div className="relative mt-5 grid max-w-[420px] grid-cols-2 gap-2.5">
        <div className="rounded-[14px] bg-white/[0.08] p-3.5">
          <p className="text-xs text-side-muted">Half decided by</p>
          <p className="mt-1 font-display text-[22px] font-semibold leading-tight">
            {d50 ? fmt(d50) : "Pick a date"}
          </p>
        </div>
        <div className="rounded-[14px] bg-sel-bg p-3.5 text-sel-fg">
          <p className="text-xs">9 in 10 decided by</p>
          <p className="mt-1 font-display text-[22px] font-semibold leading-tight">
            {d90 ? fmt(d90) : "Pick a date"}
          </p>
        </div>
      </div>
      <p className="relative mt-3.5 max-w-[44ch] pr-24 text-[13px] leading-normal text-side-muted">
        {mostlyDecided &&
          "Both dates have passed, so most applications lodged then have been decided. If yours has not, it may be in the slower tail or need extra checks. "}
        Based on today&rsquo;s published times for recently decided applications. Your
        application can take more or less time.
      </p>
    </section>
  );
}
