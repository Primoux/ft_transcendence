import { OtpType, type Prisma } from '../../../generated/client.ts';
import { prisma } from '../prisma.ts';

export const userRepository = {
  async create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  },
  async findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },
  async findByUsername(username: string) {
    return prisma.user.findUnique({ where: { username } });
  },

  // user.email only set once verified : no need to filter
  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email },
      omit: { email: false },
    });
  },

  async findForAuthByUsername(username: string) {
    return prisma.user.findUnique({
      where: { username },
      omit: { passwordHash: false },
    });
  },
  async findForAuthById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      omit: { passwordHash: false },
    });
  },
  async findAll() {
    return prisma.user.findMany();
  },
  async findAllIds(): Promise<string[]> {
    const userIds = await prisma.user.findMany({
      select: { id: true },
    });
    return userIds.map(({ id }) => id);
  },
  async updateById(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({
      where: { id },
      data,
    });
  },
  async deleteById(id: string) {
    return prisma.user.delete({ where: { id } });
  },
  async countAll() {
    return prisma.user.count();
  },
  async countByPrivateStatus(isPrivate: boolean) {
    return prisma.user.count({ where: { privateProfile: isPrivate } });
  },
  async findByOAuthAccount(provider: string, providerAccountId: string) {
    const account = await prisma.oAuthAccount.findUnique({
      where: { provider_providerAccountId: { provider, providerAccountId } }, // the @@id([provider, providerAccountId])
      select: { user: true },
    });
    return account?.user ?? null;
  },

  async findPersonalData(userId: string) {
    const result = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        authSessions: { select: { createdAt: true, lastSeenAt: true, expiresAt: true } },
        oauthAccounts: { select: { provider: true, providerAccountId: true } },
        sentFriendships: {
          select: {
            status: true,
            createdAt: true,
            updatedAt: true,
            receiver: { select: { username: true } },
          },
        },
        receivedFriendships: {
          select: {
            status: true,
            createdAt: true,
            updatedAt: true,
            sender: { select: { username: true } },
          },
        },
        sessions: {
          select: {
            dailyGame: { select: { date: true, mode: true } },
            createdAt: true,
            status: true,
            guesses: {
              orderBy: { attemptNumber: 'asc' },
              select: { attemptNumber: true, guessedCard: { select: { name: true } } },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
        userAchievements: {
          select: { unlockedAt: true, achievement: { select: { title: true, description: true } } },
        },
      },
      omit: { email: false },
    });
    return result;
  },

  async createWithOAuthAccount(username: string, provider: string, providerAccountId: string) {
    return prisma.user.create({
      data: {
        username,
        oauthAccounts: { create: { provider, providerAccountId } },
      },
    });
  },

  async findMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      omit: { email: false, passwordHash: false },
    });
    if (!user) return null;
    // The hash never leaves the backend: the frontend only needs to know whether there is one
    // (accounts created with Discord have none until they set a password).
    const { passwordHash, ...me } = user;
    return { ...me, hasPassword: passwordHash !== null };
  },

  async confirmEmail(userId: string, email: string) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { email, emailVerifiedAt: new Date() },
      }),
      prisma.otpVerification.deleteMany({ where: { userId, type: OtpType.EMAIL_IS_VALID } }),
    ]);
  },

  async purgeUnverified(olderThan: Date) {
    const result = await prisma.user.deleteMany({
      where: {
        emailVerifiedAt: null,
        createdAt: {
          lt: olderThan,
        },
      },
    });
    return result;
  },
};
