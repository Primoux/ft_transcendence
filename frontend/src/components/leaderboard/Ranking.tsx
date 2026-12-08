import type { ReactNode } from 'react';
import { Link } from 'react-router';
import Spinner from '../Spinner.tsx';
import ErrorMessage from '../ErrorMessage.tsx';
import { Avatar } from '../Avatar.tsx';
import type { LeaderboardStatus } from '../hooks/useLeaderboard.tsx';
import { useAuth } from '../../useAuth.ts';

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
        className="flex min-w-0 flex-1 items-center gap-2 font-beleren sm:gap-3"
      >
        <span className={`w-7 shrink-0 tabular-nums ${rankColor}`}>#{rank}</span>
        {/* hidden on the narrowest phones so the username keeps some room */}
        <Avatar user={player} className="hidden h-8 w-8 shrink-0 min-[360px]:block" />
        <span className="truncate">{player.username}</span>
      </Link>
      <span className="flex shrink-0 gap-2 text-sm tabular-nums opacity-70">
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

export const scopes = [
  { id: 'friends', label: 'Friends' },
  { id: 'global', label: 'Global' },
] as const;

export type Scope = (typeof scopes)[number]['id'];

export default Ranking;
