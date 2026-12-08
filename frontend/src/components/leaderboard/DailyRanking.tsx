import { ChevronLeft, ChevronRight } from 'lucide-react';
import Card3D, { CARD_BACK_URL } from '../Card3D.tsx';
import { useLeaderboard } from '../hooks/useLeaderboard.tsx';
import { useDailyCard } from '../hooks/useDailyCard.tsx';
import type { DailyLeaderboardEntry } from '../../types/leaderboard.ts';
import { formatDay, shiftDay, todayUtc } from './days.ts';
import Ranking, { type Scope } from './Ranking.tsx';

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
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        <button
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Previous day"
          onClick={() => onDayChange(shiftDay(day, -1))}
        >
          <ChevronLeft className="size-5" />
        </button>
        <h2 className="min-w-0 flex-1 text-center font-beleren text-xl sm:min-w-48 sm:flex-none sm:text-2xl">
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

export default DailyRanking;
