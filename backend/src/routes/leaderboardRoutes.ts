import type { Request, Response } from 'express';
import express from 'express';
import * as zod from 'zod';
import { GameMode } from '../../generated/client.ts';
import { leaderboardService } from '../services/leaderboard.ts';
import {
  allTimeLeaderboardQuerySchema,
  dailyLeaderboardQuerySchema,
} from '../utils/validation/zodSchema.ts';

const router = express.Router();

router.get('/daily/friends', async (req: Request, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }

  const parsedQuery = dailyLeaderboardQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(400).json({ err: zod.flattenError(parsedQuery.error) });
  }

  const { date, limit } = parsedQuery.data;

  const leaderboard = await leaderboardService.getDailyFriendsLeaderboard(
    req.userId,
    date,
    GameMode.CLASSIC,
    limit,
  );

  return res.status(200).json({ leaderboard });
});

router.get('/daily/global', async (req: Request, res: Response) => {
  const parsedQuery = dailyLeaderboardQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(400).json({ err: zod.flattenError(parsedQuery.error) });
  }

  const { date, limit } = parsedQuery.data;

  const leaderboard = await leaderboardService.getDailyGlobalLeaderboard(
    date,
    GameMode.CLASSIC,
    limit,
  );

  return res.status(200).json({ leaderboard });
});

router.get('/all-time/friends', async (req: Request, res: Response) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }

  const parsedQuery = allTimeLeaderboardQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(400).json({ err: zod.flattenError(parsedQuery.error) });
  }

  const { limit } = parsedQuery.data;

  const leaderboard = await leaderboardService.getAllTimeFriendsLeaderboard(
    req.userId,
    GameMode.CLASSIC,
    limit,
  );

  return res.status(200).json({ leaderboard });
});

router.get('/all-time/global', async (req: Request, res: Response) => {
  const parsedQuery = allTimeLeaderboardQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return res.status(400).json({ err: zod.flattenError(parsedQuery.error) });
  }

  const { limit } = parsedQuery.data;

  const leaderboard = await leaderboardService.getAllTimeGlobalLeaderboard(GameMode.CLASSIC, limit);

  return res.status(200).json({ leaderboard });
});

export default router;
