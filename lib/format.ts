export function formatDays(days: number): string {
  if (days < 31) return `${days} day${days === 1 ? "" : "s"}`;
  if (days < 365) {
    const months = Math.round((days / 30.44) * 10) / 10;
    return `${months} month${months === 1 ? "" : "s"}`;
  }
  const years = Math.round((days / 365.25) * 10) / 10;
  return `${years} year${years === 1 ? "" : "s"}`;
}

/** "Visitor" -> "Visitor visa", but "Student visa" stays as is. */
export function visaTitle(name: string): string {
  return /visa\s*$/i.test(name) ? name : `${name} visa`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

/** True when Home Affairs has not published fresh data for a while. */
export function isStale(iso: string): boolean {
  return daysSince(iso) > 45;
}
