import express from 'express';
import { randomInt } from 'node:crypto';
import * as zod from 'zod';
import { userRepository } from '../data/repositories/index.ts';
import { requireRole } from '../middleware/roleMiddleware.ts';
import { changeRoleSchema } from '../utils/validation/zodSchema.ts';
import { Prisma, type Role } from '../../generated/client.ts';
import { deleteAvatar } from '../services/avatars.ts';
import { deleteAccount } from '../services/accounts.ts';
import { notifyUsernameReset } from '../services/notifications.ts';
import { sendValidationError } from '../utils/validation/validationError.ts';

const router = express.Router();

// Higher number = more powers.
const rank: Record<Role, number> = { USER: 0, MODERATOR: 1, ADMIN: 2, OWNER: 3 };

/**
 * Staff can only act on someone strictly below them.
 * That also rules out acting on yourself (same rank) and on the owner (nobody is above).
 */
function outranks(me: { role: Role }, target: { role: Role }) {
  return rank[me.role] > rank[target.role];
}

// every route of this file is reserved to staff
router.use(requireRole('MODERATOR', 'ADMIN', 'OWNER'));

/**
 * @returns all users, for the admin page.
 */
router.get('/users', async (req, res) => {
  const users = await userRepository.findAll();
  res.json(users);
});

/**
 * Changes the role of a user. Moderators can't change roles.
 * - nobody can touch the owner (and the schema forbids giving OWNER)
 * - only the owner can promote someone to admin or demote an admin
 */
router.patch('/users/:id/role', requireRole('ADMIN', 'OWNER'), async (req, res) => {
  const parsedData = zod.safeParse(changeRoleSchema, req.body);
  if (!parsedData.success) return sendValidationError(res, parsedData.error);

  const { role } = parsedData.data;

  // the extra middleware breaks Express' param typing, but ":id" is always a single string
  const target = await userRepository.findById(req.params.id as string);
  if (!target) {
    return res.status(404).json({ error: 'no such user' });
  }
  if (target.role === 'OWNER') {
    return res.status(403).json({ error: "The owner's role can't be changed" });
  }

  // requireRole already checked the role, but doesn't hand it over: read it again
  const me = await userRepository.findById(req.userId!);
  if (!me) {
    return res.status(500).json({ error: 'Internal server error' });
  }
  if (target.id === me.id) {
    return res.status(403).json({ error: "You can't change your own role" });
  }
  const touchesAdmin = target.role === 'ADMIN' || role === 'ADMIN';
  if (touchesAdmin && me.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only the owner can manage admins' });
  }

  const updated = await userRepository.updateById(target.id, { role });
  res.json(updated);
});

/**
 * Deletes a user's account and everything tied to it. Moderators can't delete.
 * - nobody can delete the owner, nor their own account from here
 * - only the owner can delete an admin
 */
router.delete('/users/:id', requireRole('ADMIN', 'OWNER'), async (req, res) => {
  const target = await userRepository.findById(req.params.id as string);
  if (!target) {
    return res.status(404).json({ error: 'no such user' });
  }
  if (target.role === 'OWNER') {
    return res.status(403).json({ error: "The owner can't be deleted" });
  }

  const me = await userRepository.findById(req.userId!);
  if (!me) {
    return res.status(500).json({ error: 'Internal server error' });
  }
  if (target.id === me.id) {
    return res.status(403).json({ error: "You can't delete your own account from here" });
  }
  if (target.role === 'ADMIN' && me.role !== 'OWNER') {
    return res.status(403).json({ error: 'Only the owner can delete an admin' });
  }

  await deleteAccount(target);
  res.status(204).end();
});

/**
 * Resets a user's username to "user" + 8 random digits (an offensive name, say),
 * for any staff member, on someone below them. The user gets an email with their new username.
 */
router.patch('/users/:id/username', async (req, res) => {
  // findMe and not findById: the email is hidden by default, and we need it to warn the user
  const target = await userRepository.findMe(req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'no such user' });
  }
  const me = await userRepository.findById(req.userId!);
  if (!me) {
    return res.status(500).json({ error: 'Internal server error' });
  }
  if (!outranks(me, target)) {
    return res.status(403).json({ error: 'You can only rename someone below you' });
  }

  // a clash is very unlikely (1 in 100 million per account), but the username is unique: try again if it happens
  for (let attempt = 0; attempt < 5; attempt++) {
    const username = 'user' + randomInt(100_000_000).toString().padStart(8, '0');
    try {
      const updated = await userRepository.updateById(target.id, { username });
      if (target.email) await notifyUsernameReset(target.email, username);
      return res.json(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') continue;
      throw error;
    }
  }
  res.status(500).json({ error: "Couldn't find a free username" });
});

/**
 * Removes a user's avatar, for any staff member, on someone below them.
 */
router.delete('/users/:id/avatar', async (req, res) => {
  const target = await userRepository.findById(req.params.id);
  if (!target) {
    return res.status(404).json({ error: 'no such user' });
  }
  const me = await userRepository.findById(req.userId!);
  if (!me) {
    return res.status(500).json({ error: 'Internal server error' });
  }
  if (!outranks(me, target)) {
    return res.status(403).json({ error: 'You can only remove the avatar of someone below you' });
  }

  const updated = await userRepository.updateById(target.id, { avatarKey: null });
  if (target.avatarKey) await deleteAvatar(target.avatarKey);
  res.json(updated);
});

export default router;
