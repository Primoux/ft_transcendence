// Mirrors the backend's DailyLeaderboardStats / GlobalLeaderboardStats
// (backend/src/data/repositories/game-session.repository.ts).

/** One player who won the daily game, in GET /dle/classic/leaderboard/friends. */
export type DailyLeaderboardEntry = {
  username: string;
  avatarKey: string | null;
  totalGuesses: number;
  /** time from opening the day's game to the win; null for games won before it was recorded */
  timeMs: number | null;
};

/** One player of the all-time ranking, in GET /dle/classic/leaderboard/global. */
export type GlobalLeaderboardEntry = {
  username: string;
  avatarKey: string | null;
  wins: number;
  avgGuessesOnWins: number;
  totalGuesses: number;
  avgTimeMsOnWins: number | null;
};
