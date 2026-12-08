import { useEffect, useState } from 'react';
import type { DailyCard } from '../../types/leaderboard.ts';

type DailyCardState = { day: string; card: DailyCard | null };

/**
 * The card of one day from GET /dle/classic/daily-card. null while loading, on error,
 * or when the backend hides it (no game that day, or today's card not found yet).
 */
export function useDailyCard(day: string): DailyCard | null {
  const [state, setState] = useState<DailyCardState | null>(null);

  useEffect(() => {
    const abortController = new AbortController();

    async function fetchDailyCard() {
      try {
        const response = await fetch(`/api/dle/classic/daily-card?date=${day}`, {
          signal: abortController.signal,
        });
        const body: { card: DailyCard | null } = response.ok
          ? await response.json()
          : { card: null };
        setState({ day, card: body.card });
      } catch (error) {
        if (!abortController.signal.aborted) {
          console.error(error);
          setState({ day, card: null });
        }
      }
    }

    fetchDailyCard();
    return () => abortController.abort('stale content');
  }, [day]);

  // tied to its day, so the previous day's card isn't shown while the new one loads
  return state?.day === day ? state.card : null;
}
