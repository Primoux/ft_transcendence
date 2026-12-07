// Days are "YYYY-MM-DD" strings in UTC, like the backend's daily games
// (normalizeToUtcDay): a new card starts at midnight UTC, not local midnight.
export function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export function shiftDay(day: string, days: number) {
  const date = new Date(day); // "YYYY-MM-DD" is parsed as midnight UTC
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDay(day: string) {
  // in the site's language (<html lang>), not the browser's: a French browser would
  // otherwise get a French date in the middle of English text
  return new Date(day).toLocaleDateString(document.documentElement.lang, {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
}

// a valid past or current day from the url, today otherwise
export function parseDay(raw: string | null) {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(new Date(raw).getTime())) {
    return todayUtc();
  }
  return raw > todayUtc() ? todayUtc() : raw;
}
