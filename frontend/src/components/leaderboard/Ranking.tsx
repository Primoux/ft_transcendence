import type { ReactNode } from 'react';
import Spinner from '../Spinner.tsx';
import ErrorMessage from '../ErrorMessage.tsx';
import type { LeaderboardStatus } from '../hooks/useLeaderboard.tsx';
import LeaderboardRow from './LeaderboardRow.tsx';

// fixed width so the numbers of every row line up under their header
const columnClass = 'w-14 shrink-0 text-right sm:w-24';

type Player = { username: string; avatarKey: string | null };

export type Column<Entry> = { label: string; value: (entry: Entry) => ReactNode };

type RankingProps<Entry> = {
  result: LeaderboardStatus<Entry>;
  empty: string;
  columns: Column<Entry>[];
  // a single row (e.g. the winner of the day): no rank, no column headers
  lone?: boolean;
};

// the loading / error / empty / list states shared by both tabs
function Ranking<Entry extends Player>({
  result,
  empty,
  columns,
  lone = false,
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
    <div className="flex flex-col gap-2">
      {/* px and gap match the rows so each label sits above its column */}
      {!lone && (
        <div className="flex justify-end gap-2 px-2 text-xs leading-tight opacity-70">
          {columns.map((column) => (
            <span key={column.label} className={columnClass}>
              {column.label}
            </span>
          ))}
        </div>
      )}
      <ol className="divide-y divide-base-300">
        {result.entries.map((entry, i) => (
          <LeaderboardRow key={entry.username} rank={lone ? undefined : i + 1} player={entry}>
            <span className="flex shrink-0 gap-2 text-sm tabular-nums opacity-70">
              {columns.map((column) => (
                <span key={column.label} className={columnClass}>
                  {column.value(entry)}
                </span>
              ))}
            </span>
          </LeaderboardRow>
        ))}
      </ol>
    </div>
  );
}

export const scopes = [
  { id: 'friends', label: 'Friends' },
  { id: 'global', label: 'Global' },
] as const;

export type Scope = (typeof scopes)[number]['id'];

export default Ranking;
