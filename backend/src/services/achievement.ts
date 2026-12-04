import { SpecialAchievementId } from "../types/achievement";
import { achievementRepository } from '../data/repositories/index.ts';
import type { Achievement } from "../../generated/client.ts";

export const achievementService = {
  async findSpecial(specialId: SpecialAchievementId): Promise<Achievement | null> {
    return achievementRepository.findById(specialId);
  },
};
