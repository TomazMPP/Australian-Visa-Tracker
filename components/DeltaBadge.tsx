import { ArrowDownRightIcon, ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { formatDate } from "@/lib/format";

/**
 * Change in processing days since a baseline measurement. Longer waits are
 * bad (red, up arrow); shorter are good (green, down arrow). Direction is
 * always carried by the arrow + sign, never by color alone.
 */
export default function DeltaBadge({
  days,
  baselineAt,
  className = "",
}: {
  days: number;
  baselineAt: string;
  className?: string;
}) {
  if (days === 0) {
    return (
      <span
        className={`text-ink-3 ${className}`}
        title={`Unchanged since ${formatDate(baselineAt)}`}
      >
        &plusmn;0d
      </span>
    );
  }
  const worse = days > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono tabular-nums ${
        worse ? "text-bad" : "text-good"
      } ${className}`}
      title={`${worse ? "Up" : "Down"} ${Math.abs(days)} days since ${formatDate(baselineAt)}`}
    >
      {worse ? (
        <ArrowUpRightIcon size={13} aria-hidden weight="bold" />
      ) : (
        <ArrowDownRightIcon size={13} aria-hidden weight="bold" />
      )}
      {worse ? "+" : "-"}
      {Math.abs(days)}d
      <span className="sr-only">
        {worse ? "slower" : "faster"} than on {formatDate(baselineAt)}
      </span>
    </span>
  );
}
