import { useEffect, useState } from 'react';
import type { Achievement } from '../../types/achievement';

type AchievementsLoading = { status: 'loading' };
type AchievementsError = { status: 'error' };
type AchievementsPrivate = { status: 'private' };
type AchievementsLoaded = {
  status: 'loaded';
  achievements: Achievement[];
};

type AchievementsResult = AchievementsLoaded | AchievementsError | AchievementsPrivate;

type AchievementsState = {
  username: string;
  result: AchievementsResult;
};

export function useAchievements(username: string): AchievementsResult | AchievementsLoading {
  const [state, setState] = useState<AchievementsState | null>(null);

  useEffect(() => {
    const abortController = new AbortController();

    async function fetchAchievements() {
      try {
        const response = await fetch(`/api/users/${encodeURIComponent(username)}/achievements`, {
          signal: abortController.signal,
        });
        if (!response.ok) {
          if (response.status === 403) setState({ username, result: { status: 'private' } });
          else setState({ username, result: { status: 'error' } });
          return;
        }
        const achievements: Achievement[] = await response.json();
        setState({ username, result: { status: 'loaded', achievements } });
      } catch (error) {
        if (!abortController.signal.aborted) {
          console.error(error);
          setState({ username, result: { status: 'error' } });
        }
      }
    }

    fetchAchievements();
    return () => abortController.abort('stale content');
  }, [username]);

  if (state === null || state.username !== username) return { status: 'loading' };
  return state.result;
}
