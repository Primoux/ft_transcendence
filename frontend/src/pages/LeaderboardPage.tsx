import { useSearchParams } from 'react-router';
import Panel from '../components/Panel.tsx';
import Backdrop, { darkFade } from '../components/Backdrop.tsx';
import { useLeaderboard } from '../components/hooks/useLeaderboard.tsx';
import type { AllTimeLeaderboardEntry } from '../types/leaderboard.ts';
import { getGameMode } from '../gameModes.ts';
import Ranking, { scopes, type Scope } from '../components/leaderboard/Ranking.tsx';
import { parseDay } from '../components/leaderboard/days.ts';
import DailyRanking from '../components/leaderboard/DailyRanking.tsx';

// the leaderboard routes are the classic mode's
const mode = getGameMode('classic');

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
