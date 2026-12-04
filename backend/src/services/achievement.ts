import { SpecialAchievementId } from "../types/achievement";
import { achievementRepository } from '../data/repositories/index.ts';

export const achievementService = {
  async unlockSpecial(userId: string, specialId: SpecialAchievementId) {
    return achievementRepository.unlockForUser(userId, specialId);
  },
};
