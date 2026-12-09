import { Message, Prisma } from '../../../generated/client.ts';
import { prisma } from '../prisma.ts';

export const messageRepository = {
  async create(data: Prisma.MessageUncheckedCreateInput) {
    return prisma.message.create({ data });
  },
  async findById(id: string) {
    return prisma.message.findUnique({ where: { id } });
  },
  async findConversation(
    userId1: string,
    userId2: string,
    options: { limit: number; cursor?: string },
  ): Promise<Message[]> {
    return prisma.message.findMany({
      where: {
        OR: [
          { senderId: userId1, receiverId: userId2 },
          { senderId: userId2, receiverId: userId1 },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: options.limit,
      ...(options?.cursor && {
        cursor: { id: options.cursor },
        skip: 1,
      }),
    });
  },
  async deleteById(id: string) {
    return prisma.message.delete({ where: { id } });
  },
};
