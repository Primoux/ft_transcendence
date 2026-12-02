import type { GameMode, MagicCard, Prisma } from '../../../generated/client.ts';
import { prisma } from '../prisma.ts';

export const dailyGameRepository = {
  async create(data: Prisma.DailyGameUncheckedCreateInput) {
    return prisma.dailyGame.create({ data });
  },
  async findByDateAndMode(date: Date, mode: GameMode) {
    return prisma.dailyGame.findUnique({
      where: {
        mode_date: {
          date,
          mode,
        },
      },
    });
  },
  async findTargetCard(id: string): Promise<MagicCard | null> {
    const dailyGame = await prisma.dailyGame.findUnique({
      where: { id },
      select: { targetCard: true },
    });
    return dailyGame?.targetCard ?? null;
  },
  async findOrCreate(targetCardId: string, date: Date, mode: GameMode) {
    return prisma.dailyGame.upsert({
      where: {
        mode_date: {
          date,
          mode,
        },
      },
      update: {},
      create: {
        date,
        mode,
        targetCardId,
      },
    });
  },
  async countByMode() {
    return prisma.dailyGame.groupBy({
      by: ['mode'],
      _count: true,
    });
  },
};
