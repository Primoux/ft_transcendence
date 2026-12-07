// Mirrors the backend's DailyLeaderboardStats / AllTimeLeaderboardStats
// (backend/src/data/repositories/game-session.repository.ts).

/** One player who won the daily game, in GET /dle/classic/leaderboard/daily/{friends,global}. */
export type DailyLeaderboardEntry = {
  username: string;
  avatarKey: string | null;
  totalGuesses: number;
  /** time from opening the day's game to the win; null for games won before it was recorded */
  timeMs: number | null;
};

/** One player of the all-time ranking, in GET /dle/classic/leaderboard/all-time/{friends,global}. */
export type AllTimeLeaderboardEntry = {
  username: string;
  avatarKey: string | null;
  wins: number;
  avgGuessesOnWins: number;
  totalGuesses: number;
  avgTimeMsOnWins: number | null;
};

/** The card of one day, in GET /dle/classic/daily-card. */
export type DailyCard = {
  name: string;
  imageUrl: string;
};
