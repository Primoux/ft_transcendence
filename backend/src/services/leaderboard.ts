import type { GameMode } from '../../generated/client.ts';
import {
  friendshipRepository,
  gameSessionRepository,
  userRepository,
  type AllTimeLeaderboardStats,
  type DailyLeaderboardStats,
} from '../data/repositories/index.ts';
import { normalizeToUtcDay } from '../utils/date.ts';

export const DEFAULT_LEADERBOARD_LIMIT = 50;
export const MAX_LEADERBOARD_LIMIT = 100;

export const leaderboardService = {
  async getDailyFriendsLeaderboard(
    userId: string,
    date: Date,
    mode: GameMode,
    limit: number = DEFAULT_LEADERBOARD_LIMIT,
  ): Promise<DailyLeaderboardStats[]> {
    const normalizedDate = normalizeToUtcDay(date);

    const friendIds = await friendshipRepository.findFriendIds(userId);
    const participantIds = [userId, ...friendIds];

    return gameSessionRepository.findDailyLeaderboardByUserIds(
      normalizedDate,
      mode,
      participantIds,
      true,
      limit,
    );
  },
  async getDailyGlobalLeaderboard(
    date: Date,
    mode: GameMode,
    limit: number = DEFAULT_LEADERBOARD_LIMIT,
  ): Promise<DailyLeaderboardStats[]> {
    const normalizedDate = normalizeToUtcDay(date);

    const userIds = await userRepository.findAllIds();

    return gameSessionRepository.findDailyLeaderboardByUserIds(
      normalizedDate,
      mode,
      userIds,
      false,
      limit,
    );
  },
  async getAllTimeFriendsLeaderboard(
    userId: string,
    mode: GameMode,
    limit: number = DEFAULT_LEADERBOARD_LIMIT,
  ): Promise<AllTimeLeaderboardStats[]> {
    const friendIds = await friendshipRepository.findFriendIds(userId);
    const participantIds = [userId, ...friendIds];

    return gameSessionRepository.findAlltimeLeaderboardByUserIds(mode, participantIds, true, limit);
  },
  async getAllTimeGlobalLeaderboard(
    mode: GameMode,
    limit: number = DEFAULT_LEADERBOARD_LIMIT,
  ): Promise<AllTimeLeaderboardStats[]> {
    const userIds = await userRepository.findAllIds();

    return gameSessionRepository.findAlltimeLeaderboardByUserIds(mode, userIds, false, limit);
  },
};
