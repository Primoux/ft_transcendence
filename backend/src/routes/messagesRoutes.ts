import express from 'express';
import { userRepository } from '../data/repositories/index.ts';
import {
  DEFAULT_MESSAGES_LIMIT,
  MAX_MESSAGES_LIMIT,
  messagesService,
} from '../services/messages.ts';

const router = express.Router();

router.get('/with/:username', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }

  const rawLimit = typeof req.query.limit === 'string' ? req.query.limit : undefined;
  let limit: number | undefined;

  if (rawLimit !== undefined) {
    const parsedLimit = Number(rawLimit);

    if (
      rawLimit === '' ||
      !Number.isInteger(parsedLimit) ||
      parsedLimit < 1 ||
      parsedLimit > MAX_MESSAGES_LIMIT
    ) {
      return res.status(400).json({
        err: `limit must be an integer between 1 and ${MAX_MESSAGES_LIMIT}`,
      });
    }
    limit = parsedLimit;
  } else {
    limit = DEFAULT_MESSAGES_LIMIT;
  }

  const rawCursor = typeof req.query.limit === 'string' ? req.query.limit : undefined;
  let cursor: string | undefined;

  if (rawCursor !== undefined) {
    if (rawCursor.trim() === '') {
      return res.status(400).json({ err: 'cursor must be a non-empty string' });
    }
    cursor = rawCursor.trim();
  }

  const otherUser = await userRepository.findByUsername(req.params.username);
  if (!otherUser) {
    return res.status(404).json({ err: 'User not found' });
  }

  const result = await messagesService.getConversation(req.userId, otherUser.id, { limit, cursor });

  if (!result.ok) {
    switch (result.reason) {
      case 'SELF_CONVERSATION':
        return res.status(400).json({ err: 'Cannot fetch conversation with yourself' });
      case 'NOT_FRIENDS':
        return res.status(403).json({ err: 'You are not friends with this user' });
    }
  }
  return res.status(200).json({
    messages: result.messages,
    nextCursor: result.nextCursor,
  });
});

export default router;
