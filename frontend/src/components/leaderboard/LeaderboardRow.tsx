import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../Avatar.tsx';
import { useAuth } from '../../useAuth.ts';

type LeaderboardRowProps = {
  // left out for a lone row (e.g. the winner of the day), where a rank says nothing:
  // its column stays, empty
  rank?: number;
  player: { username: string; avatarKey: string | null };
  children: ReactNode;
};

// one row of a ranking list (the list draws the separators), on the leaderboard page
// and in the game page's DailyStats panel
function LeaderboardRow({ rank, player, children }: LeaderboardRowProps) {
  const isMe = useAuth().authState.user?.username === player.username;
  return (
    <li
      className={`flex items-center justify-between gap-2 px-2 py-1.5 sm:gap-4 ${isMe ? 'bg-accent/10' : ''}`}
    >
      <Link
        to={`/users/${player.username}`}
        className="flex min-w-0 flex-1 items-center gap-2 font-beleren sm:gap-3"
      >
        {/* kept empty without a rank, so the avatar lines up with the ranked rows */}
        <span className="w-7 shrink-0 tabular-nums opacity-50">
          {rank !== undefined && `#${rank}`}
        </span>
        {/* hidden on the narrowest phones so the username keeps some room */}
        <Avatar user={player} className="hidden h-6 w-6 shrink-0 min-[360px]:block" />
        <span className="truncate">{player.username}</span>
      </Link>
      {children}
    </li>
  );
}

export default LeaderboardRow;
