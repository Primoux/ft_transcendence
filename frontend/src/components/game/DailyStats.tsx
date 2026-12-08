import { Link } from 'react-router';

export type PlayerResult = {
  username: string;
  guesses: number;
  // ISO date-time of the winning guess
  foundAt: string;
};

export type DailyStatsData = {
  foundCount: number;
  // friends who found today's card, best first
  friends: PlayerResult[];
  // first public player to find today's card
  winner: PlayerResult | null;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function ResultRow({ result, rank }: { result: PlayerResult; rank?: number }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-base-300 bg-base-100 px-3 py-2 sm:px-4">
      <span className="font-beleren whitespace-nowrap">
        {rank !== undefined && <span className="mr-2 opacity-50">#{rank}</span>}
        {result.username}
      </span>
      <span className="text-sm whitespace-nowrap opacity-70">
        {result.guesses} {result.guesses === 1 ? 'guess' : 'guesses'} · {formatTime(result.foundAt)}
      </span>
    </li>
  );
}

function DailyStats({ title, stats }: { title: string; stats: DailyStatsData }) {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-center font-beleren-sc text-5xl">{title}</h1>
      <p>
        {stats.foundCount === 1 ? '1 person has found' : `${stats.foundCount} people have found`}{' '}
        today's card.
      </p>

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-beleren text-xl sm:text-2xl">Friends leaderboard</h2>
          <Link
            to="/leaderboard"
            className="link link-hover shrink-0 text-sm whitespace-nowrap opacity-70"
          >
            See all
          </Link>
        </div>
        {stats.friends.length > 0 ? (
          <ol className="flex flex-col gap-2">
            {stats.friends.map((friend, i) => (
              <ResultRow key={friend.username} result={friend} rank={i + 1} />
            ))}
          </ol>
        ) : (
          <p className="text-sm opacity-70">None of your friends has found it yet.</p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-beleren text-xl sm:text-2xl">Winner of the day</h2>
        {stats.winner ? (
          <ul>
            <ResultRow result={stats.winner} />
          </ul>
        ) : (
          <p className="text-sm opacity-70">Nobody has found it yet. It could be you!</p>
        )}
      </div>
    </section>
  );
}

export default DailyStats;
