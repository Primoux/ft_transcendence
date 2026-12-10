import { GameStatus, type GameMode, Prisma } from '../../../generated/client.ts';
import { prisma } from '../prisma.ts';

export interface AllTimeLeaderboardStats {
  username: string;
  avatarKey: string | null;
  wins: number;
  avgGuessesOnWins: number;
  totalGuesses: number;
  avgTimeMsOnWins: number | null;
}

export interface DailyLeaderboardStats {
  username: string;
  avatarKey: string | null;
  totalGuesses: number;
  timeMs: number | null;
}

interface AllTimeLeaderboardRow {
  username: string;
  avatarKey: string | null;
  wins: bigint;
  avgGuessesOnWins: number;
  totalGuesses: bigint;
  avgTimeMsOnWins: number | null;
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
    date: Date,
    mode: GameMode,
    userIds: string[],
    includePrivate: boolean,
    limit: number,
  ): Promise<DailyLeaderboardStats[]> {
    if (userIds.length === 0) {
      return [];
    }

    const wonSessions = await prisma.gameSession.findMany({
      where: {
        userId: { in: userIds },
        status: GameStatus.WON,
        dailyGame: {
          date,
          mode,
        },
        ...(includePrivate ? {} : { user: { privateProfile: false } }),
      },
      select: {
        user: {
          select: {
            username: true,
            avatarKey: true,
          },
        },
        _count: {
          select: { guesses: true },
        },
        elapsedTimeMs: true,
      },
      orderBy: [{ guesses: { _count: 'asc' } }, { elapsedTimeMs: { sort: 'asc', nulls: 'last' } }],
      take: limit,
    });
    return wonSessions.map((wonSession): DailyLeaderboardStats => {
      return {
        username: wonSession.user.username,
        avatarKey: wonSession.user.avatarKey,
        totalGuesses: wonSession._count.guesses,
        timeMs: wonSession.elapsedTimeMs,
      };
    });
  },
  async findAlltimeLeaderboardByUserIds(
    mode: GameMode,
    userIds: string[],
    includePrivate: boolean,
    limit: number,
  ): Promise<AllTimeLeaderboardStats[]> {
    if (userIds.length === 0) {
      return [];
    }

    const privateFilter = includePrivate
      ? Prisma.empty
      : Prisma.sql`AND u."privateProfile" = false`;

    const rows = await prisma.$queryRaw<AllTimeLeaderboardRow[]>`
      SELECT
        u.username,
        u."avatarKey",
        COUNT(*) FILTER (WHERE gs.status = 'WON') AS wins,
        COALESCE(
          AVG(g.guess_count) FILTER (WHERE gs.status = 'WON'),
          0
        )::float AS "avgGuessesOnWins",
        COALESCE(SUM(g.guess_count), 0)::bigint AS "totalGuesses",
        COALESCE(
          AVG(gs."elapsedTimeMs") FILTER (WHERE gs.status = 'WON'),
          0
        )::float AS "avgTimeMsOnWins"
      FROM (
        SELECT id, username, "avatarKey", "privateProfile"
        FROM "User"
        WHERE id = ANY(${userIds})
      ) u
      JOIN "GameSession" gs ON gs."userId" = u.id
      JOIN "DailyGame" dg ON dg.id = gs."dailyGameId"
      LEFT JOIN (
        SELECT "gameSessionId", COUNT(*) AS guess_count
        FROM "Guess"
        GROUP BY "gameSessionId"
      ) g ON g."gameSessionId" = gs.id
      WHERE dg.mode = ${mode}::"GameMode"
        ${privateFilter}
      GROUP BY u.username, u."avatarKey"
      HAVING COUNT(*) FILTER (WHERE gs.status = 'WON') > 0
      ORDER BY
        wins DESC,
        "avgGuessesOnWins" ASC,
        "avgTimeMsOnWins" ASC
      LIMIT ${limit}
    `;

    return rows.map((row): AllTimeLeaderboardStats => ({
      username: row.username,
      avatarKey: row.avatarKey,
      wins: Number(row.wins),
      avgGuessesOnWins: Number(row.avgGuessesOnWins.toFixed(2)),
      totalGuesses: Number(row.totalGuesses),
      avgTimeMsOnWins: row.avgTimeMsOnWins,
    }));
  },
  async updateById(id: string, data: Prisma.GameSessionUpdateInput) {
    return prisma.gameSession.update({
      where: { id },
      data,
    });
  },
  async countWinnersByDailyGameId(dailyGameId: string) {
    return prisma.gameSession.count({
      where: {
        dailyGameId,
        status: GameStatus.WON,
      },
    });
  },
  // The player's place among the day's winners (1 = first to find the card), from the
  // win time: createdAt + elapsedTimeMs. Wins saved before elapsedTimeMs existed count
  // as won at createdAt.
  async findWinnerRank(sessionId: string): Promise<number> {
    const rows = await prisma.$queryRaw<{ rank: number }[]>`
      SELECT COUNT(*)::int AS rank
      FROM "GameSession" me
      JOIN "GameSession" other ON other."dailyGameId" = me."dailyGameId"
      WHERE me.id = ${sessionId}
        AND other.status = 'WON'
        AND other."createdAt" + COALESCE(other."elapsedTimeMs", 0) * interval '1 millisecond'
          <= me."createdAt" + COALESCE(me."elapsedTimeMs", 0) * interval '1 millisecond'
    `;
    return rows[0].rank;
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
