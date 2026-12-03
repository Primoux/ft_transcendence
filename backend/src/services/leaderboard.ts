import type { GameMode } from '../../generated/client.ts';
import {
  dailyGameRepository,
  friendshipRepository,
  gameSessionRepository,
} from '../data/repositories/index.ts';
import { normalizeToUtcDay } from '../utils/date.ts';

export const leaderboardService = {
  async getDailyFriendsLeaderboard(userId: string, date: Date, mode: GameMode) {
    const normalizedDate = normalizeToUtcDay(date);

    const [friendIds, dailyGame] = await Promise.all([
      friendshipRepository.findFriendIds(userId),
      dailyGameRepository.findByDateAndMode(normalizedDate, mode),
    ]);
    if (!dailyGame) return [];

    const participantIds = [userId, ...friendIds];

    return gameSessionRepository.findDailyLeaderboardByUserIds(dailyGame.id, participantIds);
  },
};
