"use client";

import { useState } from "react";

function addDays(iso: string, days: number): Date {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d;
}

function fmt(d: Date): string {
  return d.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * "I applied on X" widget. Projects the current percentiles forward from
 * the user's lodgement date. Estimates only: current published times
 * describe recently decided applications, not a guarantee.
 */
export default function Estimator({
  p50,
  p90,
  streamName,
}: {
  p50: number;
  p90: number;
  streamName: string | null;
}) {
  const [applied, setApplied] = useState("");

  const today = new Date();
  const d50 = applied ? addDays(applied, p50) : null;
  const d90 = applied ? addDays(applied, p90) : null;
  const mostlyDecided = d90 !== null && d90 < today;

  return (
    <section className="rounded-2xl border border-hairline bg-surface p-5">
      <h2 className="text-xl font-semibold tracking-tight text-ink">
        Estimate your decision date
      </h2>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="applied-on" className="text-sm text-ink-2">
            When did you apply{streamName ? ` (${streamName} stream)` : ""}?
          </label>
          <input
            id="applied-on"
            type="date"
            value={applied}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setApplied(e.target.value)}
            className="w-fit rounded-xl border border-hairline bg-page px-4 py-2.5 text-ink focus:border-accent focus:ring-2 focus:ring-accent/30 focus:outline-none"
          />
        </div>
      </div>

      {d50 && d90 ? (
        <div className="mt-5 space-y-2 text-sm text-ink-2">
          <p>
            Half of applications are processed within {p50} days: for you,
            around <strong className="font-medium text-ink">{fmt(d50)}</strong>.
          </p>
          <p>
            9 in 10 are processed within {p90} days: by{" "}
            <strong className="font-medium text-ink">{fmt(d90)}</strong>.
          </p>
          {mostlyDecided && (
            <p className="text-ink-3">
              Both dates have passed, so most applications lodged then have
              already been decided. If yours has not, it may be in the slower
              tail or need extra checks.
            </p>
          )}
          <p className="text-xs text-ink-3">
            Based on today&rsquo;s published times for recently decided
            applications. Your application can take more or less time.
          </p>
        </div>
      ) : (
        <p className="mt-5 text-sm text-ink-3">
          Pick your lodgement date to project the current processing times
          onto your application.
        </p>
      )}
    </section>
  );
}
