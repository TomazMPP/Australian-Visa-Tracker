/**
 * Percentile range bar: how processing time spreads for one visa stream.
 * Light fill runs to the 90% mark, a deeper band covers the interquartile
 * range (25% to 75%) when known, and a solid tick marks the median.
 * `max` sets the shared scale so bars are comparable side by side.
 */
export default function RangeBar({
  p25,
  p50,
  p75,
  p90,
  max,
}: {
  p25: number | null;
  p50: number;
  p75: number | null;
  p90: number;
  max: number;
}) {
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;

  return (
    <div>
      <div
        className="relative h-2.5 w-full overflow-hidden rounded-full bg-page"
        role="img"
        aria-label={`Half of applications within ${p50} days, 90% within ${p90} days`}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-accent/25"
          style={{ width: pct(p90) }}
        />
        {p25 !== null && p75 !== null && (
          <div
            className="absolute inset-y-0 bg-accent/45"
            style={{ left: pct(p25), width: `calc(${pct(p75)} - ${pct(p25)})` }}
          />
        )}
        <div
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent"
          style={{ left: pct(p50) }}
        />
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-xs text-ink-3 tabular-nums">
        <span>
          50% <span className="text-ink-2">{p50}d</span>
        </span>
        <span>
          90% <span className="text-ink-2">{p90}d</span>
        </span>
      </div>
    </div>
  );
}
