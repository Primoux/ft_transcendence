import { useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Panel from '../components/Panel.tsx';
import Backdrop, { darkFade } from '../components/Backdrop.tsx';
import Card3D, { CARD_BACK_URL } from '../components/Card3D.tsx';
import { useLeaderboard } from '../components/hooks/useLeaderboard.tsx';
import { useDailyCard } from '../components/hooks/useDailyCard.tsx';
import type { DailyLeaderboardEntry, AllTimeLeaderboardEntry } from '../types/leaderboard.ts';
import { getGameMode } from '../gameModes.ts';
import Ranking, { scopes, type Scope } from '../components/leaderboard/Ranking.tsx';
import { formatDay, parseDay, shiftDay, todayUtc } from '../components/leaderboard/days.ts';

// the leaderboard routes are the classic mode's
const mode = getGameMode('classic');

function formatDuration(ms: number) {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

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
