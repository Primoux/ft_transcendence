import { useUserStats } from './hooks/useUser';
import ErrorMessage from './ErrorMessage';
import Spinner from './Spinner';

type userStatProps = { username: string };

function UserStats({ username }: userStatProps) {
  const stats = useUserStats(username);

  if (stats.status === 'private')
    return <p className="text-sm text-base-content/70">This user has made their stats private.</p>;
  if (stats.status === 'loading') return <Spinner />;
  if (stats.status === 'error')
    return <ErrorMessage size="sm" message="Error while fetching user's stats." />;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-beleren text-lg">Game stats</h2>
      <div className="stats stats-horizontal bg-base-200 w-full">
        <div className="stat px-4 sm:px-6">
          <div className="stat-title">Games won</div>
          <div className="stat-value text-2xl">{stats.wonSessionsCount}</div>
        </div>
        <div className="stat px-4 sm:px-6">
          <div className="stat-title">Avg. guesses</div>
          <div className="stat-value text-2xl">
            {stats.avgGuessCount === null ? '—' : stats.avgGuessCount.toFixed(1)}
          </div>
          {stats.avgGuessCount === null ? <div className="stat-desc">no games won yet</div> : null}
        </div>
      </div>
    </section>
  );
}

export default UserStats;
