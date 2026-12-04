import express from 'express';
import type { Request, Response } from 'express';
import { Achievement, UserAchievement, Category } from '../../generated/client.ts';
import {
  achievementRepository,
  guessRepository,
  gameSessionRepository,
} from '../data/repositories/index.ts';
import { achievementService } from '../services/achievement.ts';
import { SpecialAchievementId } from '../types/achievement.ts';

const router = express.Router();

router.post('/achievements/guess', async (req: Request, res: Response) => {
  if (req.userId === undefined || !req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }
  try {
    const nbGuesses: number = await guessRepository.countByUserId(req.userId);
    const newAchievements: { title: string; desc: string; icon: string }[] =
      await unlockScalingAchievement(req.userId, Category.GUESS, nbGuesses);
    return res.status(newAchievements.length === 0 ? 200 : 201).json(newAchievements);
  } catch (err) {
    return res.status(500).json({ err: 'database error' });
  }
});

router.post('/achievements/win', async (req: Request, res: Response) => {
  if (req.userId === undefined || !req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }
  try {
    const nbWins: number = await gameSessionRepository.countWinsByUserId(req.userId);
    const newAchievements: { title: string; desc: string; icon: string }[] =
      await unlockScalingAchievement(req.userId, Category.WIN, nbWins);
    return res.status(newAchievements.length === 0 ? 200 : 201).json(newAchievements);
  } catch (err) {
    if (err) return res.status(500).json({ err: 'database error' });
  }
});

router.post('/achievement/first-try', async (req: Request, res: Response) => {
  if (req.userId === undefined || !req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }
  try {
    const wins: number[] = await gameSessionRepository.findWonSessionsSummary(req.userId);
    const target: Achievement | null = await achievementService.findSpecial(
      SpecialAchievementId.FIRST_TRY,
    );
    if (!target) {
      return res.status(404).json({ err: 'database error' });
    }
    for (const elt of wins) {
      if (elt === 1) {
        let unlocked: UserAchievement = await achievementRepository.unlockForUser(
          req.userId,
          target.id,
        );
        if (unlocked) {
          return res
            .status(201)
            .json({ title: target.title, desc: target.description, icon: target.icon });
        }
      }
    }
    return res.status(200);
  } catch (err) {
    return res.status(500).json({ err: 'database error' });
  }
});

const unlockScalingAchievement = async (
  userId: string,
  cat: Category,
  userTargetValue: number,
): Promise<{ title: string; desc: string; icon: string }[]> => {
  const targetAchievement: Achievement[] = await achievementRepository.findByCategory(cat);
  const newAchievements: { title: string; desc: string; icon: string }[] = [];
  for (const elt of targetAchievement) {
    if (elt.targetValue == null) {
      throw new Error();
    }
    if (elt.targetValue <= userTargetValue) {
      let unlocked: UserAchievement = await achievementRepository.unlockForUser(userId, elt.id);
      if (unlocked) {
        newAchievements.push({ title: elt.title, desc: elt.description, icon: elt.icon });
      }
    }
  }
  return newAchievements;
};
