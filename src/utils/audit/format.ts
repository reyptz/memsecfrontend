const UNITS: ReadonlyArray<{
  unit: Intl.RelativeTimeFormatUnit;
  seconds: number;
}> = [
  { unit: "year", seconds: 60 * 60 * 24 * 365 },
  { unit: "month", seconds: 60 * 60 * 24 * 30 },
  { unit: "day", seconds: 60 * 60 * 24 },
  { unit: "hour", seconds: 60 * 60 },
  { unit: "minute", seconds: 60 },
];

/** "3 hours ago", "yesterday"… for an ISO timestamp; `null` when unknown. */
export function formatRelativeTime(
  iso: string | null,
  locale: string,
  now: number = Date.now(),
): string | null {
  if (!iso) return null;
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return null;

  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const elapsedSeconds = Math.round((then - now) / 1000);
  const absolute = Math.abs(elapsedSeconds);

  for (const { unit, seconds } of UNITS) {
    if (absolute >= seconds) {
      return formatter.format(Math.trunc(elapsedSeconds / seconds), unit);
    }
  }
  return formatter.format(elapsedSeconds, "second");
}

export function shortSha(sha: string): string {
  return sha.slice(0, 7);
}
