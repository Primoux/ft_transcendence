import { useLeaderboard } from '../hooks/useLeaderboard.tsx';
import type { AllTimeLeaderboardEntry } from '../../types/leaderboard.ts';
import Ranking, { type Scope } from './Ranking.tsx';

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

export default AllTimeRanking;
