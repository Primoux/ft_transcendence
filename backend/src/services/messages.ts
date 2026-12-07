import type { Message } from '../../generated/client.ts';
import { friendshipRepository, messageRepository } from '../data/repositories/index.ts';

export const DEFAULT_MESSAGES_LIMIT = 30;
export const MAX_MESSAGES_LIMIT = 50;
export const MAX_MESSAGE_LENGTH = 2000;

export type GetConversationResult =
  | { ok: true; messages: Message[]; nextCursor: string | null }
  | { ok: false; reason: 'SELF_CONVERSATION' | 'NOT_FRIENDS' };

export type SendMessageResult =
  | { ok: true; message: Message }
  | { ok: false; reason: 'SELF_MESSAGE' | 'NOT_FRIENDS' | 'EMPTY_CONTENT' | 'CONTENT_TOO_LONG' };

export const messagesService = {
  async getConversation(
    userId1: string,
    userId2: string,
    options?: { limit?: number; cursor?: string },
  ): Promise<GetConversationResult> {
    if (userId1 === userId2) {
      return { ok: false, reason: 'SELF_CONVERSATION' };
    }

    const areFriends = await friendshipRepository.areFriends(userId1, userId2);
    if (!areFriends) {
      return { ok: false, reason: 'NOT_FRIENDS' };
    }

    const limit = options?.limit ?? DEFAULT_MESSAGES_LIMIT;
    const rows = await messageRepository.findConversation(userId1, userId2, {
      limit: limit + 1,
      cursor: options?.cursor,
    });

    const hasMore = rows.length > limit;
    const messages = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? messages[messages.length - 1].id : null;
    return { ok: true, messages, nextCursor };
  },
  async sendMessage(
    senderId: string,
    receiverId: string,
    rawContent: string,
  ): Promise<SendMessageResult> {
    if (senderId === receiverId) {
      return { ok: false, reason: 'SELF_MESSAGE' };
    }

    const content = rawContent.trim();
    if (content.length === 0) {
      return { ok: false, reason: 'EMPTY_CONTENT' };
    }
    if (content.length > MAX_MESSAGE_LENGTH) {
      return { ok: false, reason: 'CONTENT_TOO_LONG' };
    }

    const areFriends = await friendshipRepository.areFriends(senderId, receiverId);
    if (!areFriends) {
      return { ok: false, reason: 'NOT_FRIENDS' };
    }

    const message = await messageRepository.create({
      senderId,
      receiverId,
      content,
    });

    return { ok: true, message };
  },
};
