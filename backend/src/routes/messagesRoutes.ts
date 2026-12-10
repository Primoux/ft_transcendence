import express from 'express';
import { userRepository } from '../data/repositories/index.ts';
import { MAX_MESSAGE_LENGTH, messagesService } from '../services/messages.ts';
import {
  getConversationQuerySchema,
  sendMessageBodySchema,
} from '../utils/validation/zodSchema.ts';
import * as zod from 'zod';
import { io } from '../server.ts';
import { sendValidationError } from '../utils/validation/validationError.ts';

const router = express.Router();

router.get('/with/:username', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }

  const parsedQuery = getConversationQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return sendValidationError(res, parsedQuery.error);
  }

  const { limit, cursor } = parsedQuery.data;

  const otherUser = await userRepository.findByUsername(req.params.username);
  if (!otherUser) {
    return res.status(404).json({ err: 'User not found' });
  }

  const result = await messagesService.getConversation(req.userId, otherUser.id, { limit, cursor });
  if (!result.ok) {
    switch (result.reason) {
      case 'SELF_CONVERSATION':
        return res.status(400).json({ error: 'Cannot fetch conversation with yourself' });
      case 'NOT_FRIENDS':
        return res.status(403).json({ err: 'You are not friends with this user' });
    }
  }
  return res.status(200).json({
    user: otherUser,
    messages: result.messages,
    nextCursor: result.nextCursor,
  });
});

router.post('/with/:username', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ err: 'no user logged' });
  }

  const parsedBody = sendMessageBodySchema.safeParse(req.body);
  if (!parsedBody.success) {
    return sendValidationError(res, parsedBody.error);
  }

  const { content } = parsedBody.data;

  const otherUser = await userRepository.findByUsername(req.params.username);
  if (!otherUser) {
    return res.status(404).json({ err: 'User not found' });
  }

  const sender = await userRepository.findById(req.userId);
  if (!sender) {
    return res.status(404).json({ err: 'User not found' });
  }

  const result = await messagesService.sendMessage(req.userId, otherUser.id, content);
  if (!result.ok) {
    switch (result.reason) {
      case 'SELF_MESSAGE':
        return res.status(400).json({ error: 'Cannot send a message to yourself' });
      case 'EMPTY_CONTENT':
        return res.status(400).json({ err: 'Message content cannot be empty' });
      case 'CONTENT_TOO_LONG':
        return res.status(400).json({ err: `Message exceeds ${MAX_MESSAGE_LENGTH} characters` });
      case 'NOT_FRIENDS':
        return res.status(403).json({ err: 'You are not friends with this user' });
    }
  }
  io.to(`user:${result.message.senderId}`)
    .to(`user:${result.message.receiverId}`)
    .emit('message:new', { ...result.message, senderUsername: sender.username });
  return res.status(201).json({ message: result.message });
});

export default router;
