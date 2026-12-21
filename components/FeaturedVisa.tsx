"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { formatDays } from "@/lib/format";

export type FeaturedVisaData = {
  code: string;
  name: string;
  category: string;
  img: string;
  streams: number;
  p50: number; // fastest stream, 50% decided
  lo90: number; // fastest stream, 90% decided
  hi90: number; // slowest stream, 90% decided
};

const SCALE_MAX = 2809; // log-scale end, ~7.7 years
const pos = (d: number) => (Math.log(Math.max(d, 1)) / Math.log(SCALE_MAX)) * 100;
const TICKS: [string, number][] = [
  ["1 mo", 30],
  ["6 mo", 182],
  ["1 yr", 365],
  ["2 yr", 730],
];

/**
 * The home page's lead panel: pick one of the most checked visas and see its
 * headline figures, the date 9 in 10 applications lodged today are decided
 * by, and where its streams sit on a log time scale.
 */
export default function FeaturedVisa({
  visas,
  initial,
  today,
}: {
  visas: FeaturedVisaData[];
  initial: string;
  today: string;
}) {
  const [code, setCode] = useState(initial);
  const v = visas.find((x) => x.code === code) ?? visas[0];
  if (!v) return null;

  const by = new Date(new Date(today).getTime() + v.hi90 * 86_400_000).toLocaleDateString(
    "en-AU",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }
  );
  const l = pos(v.lo90);
  const w = Math.max(pos(v.hi90) - l, 1.5);

  return (
    <section aria-label="Most checked visas" className="enter card-raised relative overflow-hidden p-5 sm:p-7">
      <div
        role="group"
        aria-label="Choose a visa"
        className="grid gap-1 rounded-xl bg-soft p-1"
        style={{ gridTemplateColumns: `repeat(${visas.length}, minmax(0, 1fr))` }}
      >
        {visas.map((x) => {
          const on = x.code === v.code;
          return (
            <button
              key={x.code}
              type="button"
              aria-pressed={on}
              onClick={() => setCode(x.code)}
              className={`min-h-10 rounded-[9px] px-1 text-sm font-semibold transition-colors ${
                on ? "bg-surface text-ink shadow-[var(--shadow-1)]" : "text-ink-3 hover:text-ink"
              }`}
            >
              {x.code}
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold tracking-wide text-accent-text uppercase">
            Subclass {v.code} · {v.category}
          </p>
          <h1 className="mt-1.5 font-display text-3xl leading-[1.02] font-bold tracking-tight text-balance sm:text-[40px]">
            {v.name}
          </h1>
          <p className="mt-2 text-sm text-ink-3">
            {v.streams > 1 ? `${v.streams} streams tracked` : "One stream tracked"} · lodge today
            and 9 in 10 are decided by <b className="text-ink">{by}</b>
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={v.img}
          alt=""
          width={104}
          height={104}
          className="hidden size-[104px] shrink-0 object-contain sm:block"
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-[14px] bg-soft p-4">
          <p className="text-xs font-semibold text-ink-3">50% decided within</p>
          <p className="mt-1 font-display text-[26px] font-semibold tracking-tight">{formatDays(v.p50)}</p>
        </div>
        <div className="rounded-[14px] bg-soft p-4">
          <p className="text-xs font-semibold text-ink-3">90%, fastest stream</p>
          <p className="mt-1 font-display text-[26px] font-semibold tracking-tight">{formatDays(v.lo90)}</p>
        </div>
        <div className="rounded-[14px] bg-accent p-4 text-white dark:text-page">
          <p className="text-xs font-semibold opacity-85">90%, slowest stream</p>
          <p className="mt-1 font-display text-[26px] font-semibold tracking-tight">{formatDays(v.hi90)}</p>
        </div>
      </div>

      <div aria-hidden className="relative mt-6 h-[22px]">
        <span className="absolute inset-x-0 top-[9px] h-1 rounded-full bg-soft" />
        <span
          className="absolute top-[5px] h-3 rounded-full bg-gold ring-1 ring-black/10 transition-all duration-300"
          style={{ left: `${l}%`, width: `${w}%` }}
        />
      </div>
      <div aria-hidden className="relative mt-1 h-4 text-[11px] font-semibold text-ink-3">
        <span className="absolute left-0">1 day</span>
        {TICKS.map(([label, d]) => (
          <span key={label} className="absolute -translate-x-1/2" style={{ left: `${pos(d)}%` }}>
            {label}
          </span>
        ))}
        <span className="absolute right-0">7.7 yr</span>
      </div>

      <Link
        href={`/visa/${v.code}`}
        className="group mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-accent-text"
      >
        Streams, history and decision date
        <ArrowRightIcon size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}
