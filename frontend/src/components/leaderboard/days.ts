import type { DailyLeaderboardEntry } from '../../types/leaderboard.ts';
import type { Column } from './Ranking.tsx';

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

export function formatDuration(ms: number) {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

// the columns of a daily ranking, on the leaderboard page and in the game page's panel
export const dailyColumns: Column<DailyLeaderboardEntry>[] = [
  { label: 'Guesses', value: (entry) => entry.totalGuesses },
  { label: 'Time', value: (entry) => (entry.timeMs === null ? '–' : formatDuration(entry.timeMs)) },
];
