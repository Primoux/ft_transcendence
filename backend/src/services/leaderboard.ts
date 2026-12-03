import type { GameMode } from '../../generated/client.ts';
import {
  dailyGameRepository,
  friendshipRepository,
  gameSessionRepository,
} from '../data/repositories/index.ts';

export const leaderboardService = {
  async getDailyFriendsLeaderboard(userId: string, date: Date, mode: GameMode) {
    const [friendIds, dailyGame] = await Promise.all([
      friendshipRepository.findFriendIds(userId),
      dailyGameRepository.findByDateAndMode(date, mode),
    ]);
    if (!dailyGame) return [];

    const participantIds = [userId, ...friendIds];

    return gameSessionRepository.findDailyLeaderboardByUserIds(dailyGame.id, participantIds);
  },
};
