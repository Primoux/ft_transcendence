import { useUserStats } from '../hooks/useUser';
import ErrorMessage from '../ErrorMessage';

/** One-line summary of a friend's game stats, shown under their name in the friend list. */
function FriendStats({ username }: { username: string }) {
  const stats = useUserStats(username);

  if (stats.status === 'loading') return <span className="loading loading-dots loading-xs" />;
  if (stats.status === 'private') return <span>Private stats</span>;
  if (stats.status === 'error') return <ErrorMessage message="Stats unavailable" />;

  const average = stats.avgGuessCount === null ? '—' : stats.avgGuessCount.toFixed(1);
  return (
    <span>
      {stats.wonSessionsCount} wins · {average} avg. guesses
    </span>
  );
}

export default FriendStats;
