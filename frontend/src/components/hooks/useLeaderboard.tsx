import { useEffect, useState } from 'react';

type LeaderboardResult<Entry> = { status: 'loaded'; entries: Entry[] } | { status: 'error' };

/** What useLeaderboard gives back: still loading, failed, or the ranked entries. */
export type LeaderboardStatus<Entry> = LeaderboardResult<Entry> | { status: 'loading' };

type LeaderboardState<Entry> = {
  url: string;
  result: LeaderboardResult<Entry>;
};

/**
 * Fetches one leaderboard route (they all answer `{ leaderboard: Entry[] }`).
 * The result is tied to its url, so changing the day shows "loading" instead of the
 * previous day's ranking while the new one arrives.
 */
export function useLeaderboard<Entry>(url: string): LeaderboardStatus<Entry> {
  const [state, setState] = useState<LeaderboardState<Entry> | null>(null);

  useEffect(() => {
    const abortController = new AbortController();

    async function fetchLeaderboard() {
      try {
        const response = await fetch(url, { signal: abortController.signal });
        if (!response.ok) {
          setState({ url, result: { status: 'error' } });
          return;
        }
        const body: { leaderboard: Entry[] } = await response.json();
        setState({ url, result: { status: 'loaded', entries: body.leaderboard } });
      } catch (error) {
        if (!abortController.signal.aborted) {
          console.error(error);
          setState({ url, result: { status: 'error' } });
        }
      }
    }

    fetchLeaderboard();
    return () => abortController.abort('stale content');
  }, [url]);

  if (state === null || state.url !== url) return { status: 'loading' };
  return state.result;
}
