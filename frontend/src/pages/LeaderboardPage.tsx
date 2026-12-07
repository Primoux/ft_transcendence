import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Panel from '../components/Panel.tsx';
import Backdrop, { darkFade } from '../components/Backdrop.tsx';
import Spinner from '../components/Spinner.tsx';
import ErrorMessage from '../components/ErrorMessage.tsx';
import { Avatar } from '../components/Avatar.tsx';
import Card3D, { CARD_BACK_URL } from '../components/Card3D.tsx';
import { useLeaderboard, type LeaderboardStatus } from '../components/hooks/useLeaderboard.tsx';
import { useDailyCard } from '../components/hooks/useDailyCard.tsx';
import type { DailyLeaderboardEntry, AllTimeLeaderboardEntry } from '../types/leaderboard.ts';
import { getGameMode } from '../gameModes.ts';
import { useAuth } from '../useAuth.ts';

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

const podiumColors = ['text-amber-600', 'text-slate-500', 'text-orange-800'];

// fixed width so the numbers of every row line up under their header
const columnClass = 'w-14 shrink-0 text-right sm:w-24';

type Player = { username: string; avatarKey: string | null };

type Column<Entry> = { label: string; value: (entry: Entry) => ReactNode };

type RowProps = {
  rank: number;
  player: Player;
  values: ReactNode[];
  isMe: boolean;
};

// same look as the rows of the game page's DailyStats panel
function LeaderboardRow({ rank, player, values, isMe }: RowProps) {
  const rankColor = podiumColors[rank - 1] ?? 'opacity-50';
  return (
    <li
      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 sm:gap-4 sm:px-4 ${isMe ? 'border-accent bg-accent/10' : 'border-base-300 bg-base-100'}`}
    >
      <Link
        to={`/users/${player.username}`}
        className="flex min-w-0 items-center gap-2 font-beleren sm:gap-3"
      >
        <span className={`w-7 shrink-0 tabular-nums ${rankColor}`}>#{rank}</span>
        <Avatar user={player} className="h-8 w-8 shrink-0" />
        <span className="truncate">{player.username}</span>
      </Link>
      <span className="flex gap-2 text-sm tabular-nums opacity-70">
        {values.map((value, i) => (
          <span key={i} className={columnClass}>
            {value}
          </span>
        ))}
      </span>
    </li>
  );
}

type RankingProps<Entry> = {
  result: LeaderboardStatus<Entry>;
  empty: string;
  columns: Column<Entry>[];
};

// the loading / error / empty / list states shared by both tabs
function Ranking<Entry extends Player>({ result, empty, columns }: RankingProps<Entry>) {
  const me = useAuth().authState.user?.username;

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
    <div className="flex flex-col gap-2">
      {/* px and gap match the rows so each label sits above its column */}
      <div className="flex justify-end gap-2 px-3 text-xs leading-tight opacity-70 sm:px-4">
        {columns.map((column) => (
          <span key={column.label} className={columnClass}>
            {column.label}
          </span>
        ))}
      </div>
      <ol className="flex flex-col gap-2">
        {result.entries.map((entry, i) => (
          <LeaderboardRow
            key={entry.username}
            rank={i + 1}
            player={entry}
            values={columns.map((column) => column.value(entry))}
            isMe={entry.username === me}
          />
        ))}
      </ol>
    </div>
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
};

function DailyRanking({ day, scope, onDayChange }: DailyRankingProps) {
  // friends: you and your friends; global: every player
  const result = useLeaderboard<DailyLeaderboardEntry>(
    `/api/dle/classic/leaderboard/daily/${scope}?date=${day}`,
  );
  const card = useDailyCard(day);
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
      {/* the card back until the backend reveals it (past day, or today once found) */}
      <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
        <div className="mx-auto w-40 sm:w-44">
          <Card3D
            front={card?.imageUrl ?? CARD_BACK_URL}
            back={CARD_BACK_URL}
            frontAlt={card?.name}
            showBack={!card}
          />
        </div>
        <div className="min-w-0">
          <Ranking
            result={result}
            empty={emptyDailyMessage(scope, isToday)}
            columns={[
              { label: 'Guesses', value: (entry) => entry.totalGuesses },
              {
                label: 'Time',
                value: (entry) => (entry.timeMs === null ? '–' : formatDuration(entry.timeMs)),
              },
            ]}
          />
        </div>
      </div>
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

function AllTimeRanking({ scope }: { scope: Scope }) {
  const result = useLeaderboard<AllTimeLeaderboardEntry>(
    `/api/dle/classic/leaderboard/all-time/${scope}`,
  );

  return (
    <Ranking
      result={result}
      empty={
        scope === 'global'
          ? 'Nobody has won a game yet.'
          : 'Neither you nor your friends have won a game yet.'
      }
      columns={[
        { label: 'Wins', value: (entry) => entry.wins },
        { label: 'Avg. guesses', value: (entry) => entry.avgGuessesOnWins.toFixed(1) },
      ]}
    />
  );
}

// inactive daisyUI tabs are 50% grey, under WCAG AA's 4.5:1 on the tabs' background
function tabClass(active: boolean) {
  return `tab ${active ? 'tab-active' : 'text-base-content/70'}`;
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
    // mb-auto: top-aligned, so switching tabs doesn't move the panel as its height changes
    <main className="mb-auto flex w-full max-w-3xl flex-col gap-6 py-6">
      <Backdrop sources={[mode.wallpaper]} overlayClassName={darkFade} />

      {/* everything sits in the panel, like on the game page: the dark backdrop would
          make a title or tabs placed directly on it unreadable */}
      <Panel as="section" className="gap-6 p-6 md:p-8">
        <h1 className="text-center font-beleren-sc text-5xl">Leaderboard</h1>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" className="tabs tabs-box">
            {tabs.map(({ id, label }) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={tabClass(tab === id)}
                onClick={() => {
                  // a new tab starts on today but keeps the scope
                  const next = new URLSearchParams();
                  if (id !== 'daily') next.set('tab', id);
                  if (scope === 'global') next.set('scope', 'global');
                  setSearchParams(next);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div role="tablist" className="tabs tabs-box tabs-sm">
            {scopes.map(({ id, label }) => (
              <button
                key={id}
                role="tab"
                aria-selected={scope === id}
                className={tabClass(scope === id)}
                onClick={() => setParam('scope', id === 'global' ? 'global' : null)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'daily' ? (
          <DailyRanking
            day={day}
            scope={scope}
            onDayChange={(newDay) => setParam('date', newDay)}
          />
        ) : (
          <AllTimeRanking scope={scope} />
        )}
      </Panel>
    </main>
  );
}

export default LeaderboardPage;
