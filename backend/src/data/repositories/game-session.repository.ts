import { GameStatus, type GameMode, type Prisma } from '../../../generated/client.ts';
import { prisma } from '../prisma.ts';

export interface DailyLeaderboardEntry {
  username: string;
  guesses: number;
  updatedAt: Date;
}

export const gameSessionRepository = {
  async create(data: Prisma.GameSessionUncheckedCreateInput) {
    return prisma.gameSession.create({ data });
  },
  async findById(id: string) {
    return prisma.gameSession.findUnique({ where: { id } });
  },
  async findByUserAndDateAndMode(userId: string, date: Date, mode: GameMode) {
    return prisma.gameSession.findFirst({
      where: {
        userId,
        dailyGame: { date, mode },
      },
    });
  },
  async findByUserAndGame(userId: string, dailyGameId: string) {
    return prisma.gameSession.findUnique({
      where: {
        userId_dailyGameId: {
          userId,
          dailyGameId,
        },
      },
    });
  },
  async findWonSessionsSummary(userId: string): Promise<number[]> {
    const wonSessions = await prisma.gameSession.findMany({
      where: {
        userId,
        status: GameStatus.WON,
      },
      select: {
        _count: {
          select: { guesses: true },
        },
      },
    });
    return wonSessions.map(({ _count: { guesses } }) => guesses);
  },
  async findDailyLeaderboardByUserIds(
    dailyGameId: string,
    userIds: string[],
  ): Promise<DailyLeaderboardEntry[]> {
    const wonSessions = await prisma.gameSession.findMany({
      where: {
        userId: { in: userIds },
        status: GameStatus.WON,
        dailyGameId,
      },
      select: {
        user: {
          select: { username: true },
        },
        _count: {
          select: { guesses: true },
        },
        updatedAt: true,
      },
      orderBy: [{ guesses: { _count: 'asc' } }, { updatedAt: 'asc' }],
    });
    return wonSessions.map((wonSession): DailyLeaderboardEntry => {
      return {
        username: wonSession.user.username,
        guesses: wonSession._count.guesses,
        updatedAt: wonSession.updatedAt,
      };
    });
  },
  async updateById(id: string, data: Prisma.GameSessionUpdateInput) {
    return prisma.gameSession.update({
      where: { id },
      data,
    });
  },
  async countSince(startDate: Date) {
    return prisma.gameSession.count({
      where: { createdAt: { gte: startDate } },
    });
  },
  async countByStatus() {
    return prisma.gameSession.groupBy({
      by: ['status'],
      _count: true,
    });
  },
  async countWinsByUserId(userId: string) {
    return prisma.gameSession.count({
      where: {
        userId,
        status: GameStatus.WON,
      },
    });
  },
};
