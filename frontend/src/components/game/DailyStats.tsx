import { Link } from 'react-router';
import { useLeaderboard, type LeaderboardStatus } from '../hooks/useLeaderboard.tsx';
import type { DailyLeaderboardEntry } from '../../types/leaderboard.ts';
import { dailyColumns, formatDuration, todayUtc } from '../leaderboard/days.ts';
import Ranking from '../leaderboard/Ranking.tsx';
import { useAuth } from '../../useAuth.ts';

const FRIENDS_SHOWN = 3;

// "3 guesses · in 12m 4s"
function statsText(entry: DailyLeaderboardEntry) {
  const guesses = `${entry.totalGuesses} ${entry.totalGuesses === 1 ? 'guess' : 'guesses'}`;
  return entry.timeMs === null ? guesses : `${guesses} · in ${formatDuration(entry.timeMs)}`;
}

// the player's own place, in grey under the friends list, when it isn't in the rows shown
function MyPlace({ friends }: { friends: LeaderboardStatus<DailyLeaderboardEntry> }) {
  const me = useAuth().authState.user?.username;
  if (friends.status !== 'loaded' || !me) return null;

  const myIndex = friends.entries.findIndex((entry) => entry.username === me);
  if (myIndex !== -1 && myIndex < FRIENDS_SHOWN) return null;
  return (
    <p className="px-2 text-sm opacity-70">
      You:{' '}
      {myIndex === -1
        ? 'not found yet'
        : `#${myIndex + 1} · ${statsText(friends.entries[myIndex])}`}
    </p>
  );
}

function DailyStats({ title, foundCount }: { title: string; foundCount: number }) {
  const day = todayUtc();
  // the whole friends ranking (it includes the player) to find the player's own place
  const friends = useLeaderboard<DailyLeaderboardEntry>(
    `/api/dle/classic/leaderboard/daily/friends?date=${day}&limit=100`,
  );
  // the global ranking's first entry: fewest guesses, then fastest
  const winner = useLeaderboard<DailyLeaderboardEntry>(
    `/api/dle/classic/leaderboard/daily/global?date=${day}&limit=1`,
  );
  const topFriends: LeaderboardStatus<DailyLeaderboardEntry> =
    friends.status === 'loaded'
      ? { status: 'loaded', entries: friends.entries.slice(0, FRIENDS_SHOWN) }
      : friends;

  return (
    <section className="flex flex-col gap-4">
      {/* the found count as the title's subtitle, like the other pages' (font-matrix, muted) */}
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="font-beleren-sc text-5xl">{title}</h1>
        <p className="font-matrix opacity-70">
          {foundCount === 1 ? '1 player has' : `${foundCount} players have`} found today's card
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-beleren text-xl sm:text-2xl">Top {FRIENDS_SHOWN} friends</h2>
          <Link
            to="/leaderboard"
            className="link link-hover shrink-0 text-sm whitespace-nowrap opacity-70"
          >
            See all
          </Link>
        </div>
        <Ranking
          result={topFriends}
          empty="None of your friends has found it yet."
          columns={dailyColumns}
        />
        <MyPlace friends={friends} />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="font-beleren text-xl sm:text-2xl">Winner of the day</h2>
        <Ranking
          result={winner}
          empty="Nobody has found it yet. It could be you!"
          columns={dailyColumns}
          lone
        />
      </div>
    </section>
  );
}

export default DailyStats;
