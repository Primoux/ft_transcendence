export const SpecialAchievementId = {
  FIRST_TRY: 'first_try',
} as const;

export type SpecialAchievementId = (typeof SpecialAchievementId)[keyof typeof SpecialAchievementId];
