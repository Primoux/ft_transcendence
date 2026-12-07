import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Panel from '../components/Panel.tsx';
import Backdrop, { darkFade } from '../components/Backdrop.tsx';
import Spinner from '../components/Spinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { useLeaderboard, type LeaderboardStatus } from '../components/hooks/useLeaderboard.tsx';
import type { DailyLeaderboardEntry, GlobalLeaderboardEntry } from '../types/leaderboard.ts';
import { getGameMode } from '../gameModes.ts';

// the leaderboard routes are the classic mode's
const mode = getGameMode('classic');

// Days are "YYYY-MM-DD" strings in UTC, like the backend's daily games
// (normalizeToUtcDay): a new card starts at midnight UTC, not local midnight.
function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function shiftDay(day: string, days: number) {
  const date = new Date(day); // "YYYY-MM-DD" is parsed as midnight UTC
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatDay(day: string) {
  // in the site's language (<html lang>), not the browser's: a French browser would
  // otherwise get a French date in the middle of English text
  return new Date(day).toLocaleDateString(document.documentElement.lang, {
    dateStyle: 'long',
    timeZone: 'UTC',
  });
}

// a valid past or current day from the url, today otherwise
function parseDay(raw: string | null) {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(new Date(raw).getTime())) {
    return todayUtc();
  }
  return raw > todayUtc() ? todayUtc() : raw;
}

function formatDuration(ms: number) {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

type RowProps = {
  rank: number;
  player: { username: string; avatarKey: string | null };
  details: ReactNode;
};

// same look as the rows of the game page's DailyStats panel
function LeaderboardRow({ rank, player, details }: RowProps) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-xl border border-base-300 bg-base-100 px-4 py-2">
      <Link to={`/users/${player.username}`} className="flex items-center gap-3 font-beleren">
        <span className="w-8 opacity-50">#{rank}</span>
        <Avatar user={player} className="h-8 w-8" />
        {player.username}
      </Link>
      <span className="flex gap-3 text-sm opacity-70">{details}</span>
    </li>
  );
}

type RankingProps<Entry> = {
  result: LeaderboardStatus<Entry>;
  empty: string;
  details: (entry: Entry) => ReactNode;
};

// the loading / error / empty / list states shared by both tabs
function Ranking<Entry extends RowProps['player']>({
  result,
  empty,
  details,
}: RankingProps<Entry>) {
  if (result.status === 'loading') {
    return (
      <div className="flex justify-center">
        <Spinner />
      </div>
    );
  }
  if (result.status === 'error') {
    return <ErrorMessage size="sm" message="Error while loading the leaderboard." />;
  }
  if (result.entries.length === 0) {
    return <p className="text-sm opacity-70">{empty}</p>;
  }
  return (
    <ol className="flex flex-col gap-2">
      {result.entries.map((entry, i) => (
        <LeaderboardRow key={entry.username} rank={i + 1} player={entry} details={details(entry)} />
      ))}
    </ol>
  );
}

const scopes = [
  { id: 'friends', label: 'Friends' },
  { id: 'global', label: 'Global' },
] as const;

type Scope = (typeof scopes)[number]['id'];

type DailyRankingProps = {
  day: string;
  scope: Scope;
  onDayChange: (day: string) => void;
  onScopeChange: (scope: Scope) => void;
};

function DailyRanking({ day, scope, onDayChange, onScopeChange }: DailyRankingProps) {
  // /friends: you and your friends; /daily: every player
  const route = scope === 'friends' ? 'friends' : 'daily';
  const result = useLeaderboard<DailyLeaderboardEntry>(
    `/api/dle/classic/leaderboard/${route}?date=${day}`,
  );
  const isToday = day === todayUtc();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-center gap-4">
        <button
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Previous day"
          onClick={() => onDayChange(shiftDay(day, -1))}
        >
          <ChevronLeft className="size-5" />
        </button>
        <h2 className="min-w-48 text-center font-beleren text-2xl">
          {isToday ? 'Today' : formatDay(day)}
        </h2>
        <button
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Next day"
          disabled={isToday}
          onClick={() => onDayChange(shiftDay(day, 1))}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div role="tablist" className="tabs tabs-box tabs-sm self-center">
        {scopes.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={scope === id}
            className={`tab ${scope === id ? 'tab-active' : ''}`}
            onClick={() => onScopeChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <Ranking
        result={result}
        empty={emptyDailyMessage(scope, isToday)}
        details={(entry) => (
          <>
            <span>{plural(entry.totalGuesses, 'guess', 'guesses')}</span>
            {entry.timeMs !== null && <span>{formatDuration(entry.timeMs)}</span>}
          </>
        )}
      />
    </div>
  );
}

function emptyDailyMessage(scope: Scope, isToday: boolean) {
  if (scope === 'global') {
    return isToday ? "Nobody has found today's card yet." : 'Nobody found the card that day.';
  }
  return isToday
    ? "Neither you nor your friends have found today's card yet."
    : 'Neither you nor your friends found the card that day.';
}

function AllTimeRanking() {
  const result = useLeaderboard<GlobalLeaderboardEntry>('/api/dle/classic/leaderboard/global');

  return (
    <Ranking
      result={result}
      empty="Nobody has won a game yet."
      details={(entry) => (
        <>
          <span>{plural(entry.wins, 'win')}</span>
          <span>{entry.avgGuessesOnWins.toFixed(1)} avg. guesses</span>
        </>
      )}
    />
  );
}

const tabs = [
  { id: 'daily', label: 'Daily' },
  { id: 'all-time', label: 'All time' },
] as const;

function LeaderboardPage() {
  // tab and day live in the url: the back button, a refresh or a shared link keep them
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'all-time' ? 'all-time' : 'daily';
  const day = parseDay(searchParams.get('date'));
  const scope: Scope = searchParams.get('scope') === 'global' ? 'global' : 'friends';

  // changes one url param and keeps the others (changing the day keeps the scope, and back)
  function setParam(key: string, value: string | null) {
    setSearchParams((params) => {
      const next = new URLSearchParams(params);
      if (value === null) next.delete(key);
      else next.set(key, value);
      return next;
    });
  }

  return (
    <main className="flex w-full max-w-3xl flex-col gap-6 py-6">
      <Backdrop sources={[mode.wallpaper]} overlayClassName={darkFade} />

      {/* everything sits in the panel, like on the game page: the dark backdrop would
          make a title or tabs placed directly on it unreadable */}
      <Panel as="section" className="gap-6 p-6 md:p-8">
        <h1 className="text-center font-beleren-sc text-5xl">Leaderboard</h1>

        <div role="tablist" className="tabs tabs-box self-center">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              className={`tab ${tab === id ? 'tab-active' : ''}`}
              onClick={() => setSearchParams(id === 'daily' ? {} : { tab: id })}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'daily' ? (
          <DailyRanking
            day={day}
            scope={scope}
            onDayChange={(newDay) => setParam('date', newDay)}
            onScopeChange={(newScope) => setParam('scope', newScope === 'global' ? 'global' : null)}
          />
        ) : (
          <AllTimeRanking />
        )}
      </Panel>
    </main>
  );
}

export default LeaderboardPage;
