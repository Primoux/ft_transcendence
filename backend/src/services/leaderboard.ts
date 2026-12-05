import type { GameMode } from '../../generated/client.ts';
import {
  dailyGameRepository,
  friendshipRepository,
  gameSessionRepository,
  type DailyLeaderboardStats,
  type GlobalLeaderboardStats,
} from '../data/repositories/index.ts';
import { normalizeToUtcDay } from '../utils/date.ts';

export const DEFAULT_LEADERBOARD_LIMIT = 50;
export const MAX_LEADERBOARD_LIMIT = 100;

export const leaderboardService = {
  async getDailyFriendsLeaderboard(
    userId: string,
    date: Date,
    mode: GameMode,
  ): Promise<DailyLeaderboardStats[]> {
    const normalizedDate = normalizeToUtcDay(date);

    const [friendIds, dailyGame] = await Promise.all([
      friendshipRepository.findFriendIds(userId),
      dailyGameRepository.findByDateAndMode(normalizedDate, mode),
    ]);
    if (!dailyGame) return [];

    const participantIds = [userId, ...friendIds];

    return gameSessionRepository.findDailyLeaderboardByUserIds(dailyGame.id, participantIds);
  },
  async getGlobalLeaderboard(
    mode: GameMode,
    limit: number = DEFAULT_LEADERBOARD_LIMIT,
  ): Promise<GlobalLeaderboardStats[]> {
    return gameSessionRepository.findGlobalLeaderboard(mode, limit);
  },
};
