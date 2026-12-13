import express from 'express';
import { Prisma, FriendshipStatus, type Friendship, OtpType } from '../../generated/client.ts';
import bcrypt from 'bcryptjs';
import * as zod from 'zod';
import {
  changeUsernameSchema,
  changePasswordSchema,
  otpSchema,
} from '../utils/validation/zodSchema.ts';
import {
  userRepository,
  gameSessionRepository,
  authRepository,
  friendshipRepository,
  achievementRepository,
} from '../data/repositories/index.ts';
import { avatarUpload } from '../middleware/uploadMiddleware.ts';
import {
  normalizeAvatar,
  saveAvatar,
  deleteAvatar,
  InvalidImageError,
} from '../services/avatars.ts';
import { deleteAccount } from '../services/accounts.ts';
import { requireVerifiedEmail } from '../middleware/authMiddleware.ts';
import { io } from '../server.ts';
import { isUserOnline } from '../services/users-status.ts';
import { attemptCode, startOtp } from '../services/emailVerification.ts';
import { emailNotice, sendMail } from '../services/mailer.ts';
import { sendValidationError } from '../utils/validation/validationError.ts';

const router = express.Router();

//TODO: put this to the /services folder also add total guess count
async function getStatData(userId: string) {
  const wonSession = await gameSessionRepository.findWonSessionsSummary(userId);
  const wonSessionsCount = wonSession.length;
  const totalGuessCount = wonSession.reduce(
    (accumulator, guessCount) => accumulator + guessCount,
    0,
  );
  const avgGuessCount = wonSessionsCount > 0 ? totalGuessCount / wonSessionsCount : null;

  return { wonSessionsCount, avgGuessCount };
}

async function canViewStats(
  viewerId: string | undefined,
  owner: { id: string; privateProfile: boolean },
): Promise<boolean> {
  if (!owner.privateProfile || viewerId === owner.id) return true;
  if (!viewerId) return false;
  return friendshipRepository.areFriends(viewerId, owner.id);
}

/**
 * NOTE : the existence of this route makes any user with the username 'me' unable to access their profile.
 * Indeed, "/me" shadows "/:username where 'username' is 'me'. "
 * The issue is alrady handled by the minimum of 3 characters for all usernames.
 */

router.get('/me', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const me = await userRepository.findMe(req.userId);
  if (!me) {
    return res.status(404).json({ error: 'no such user' });
  }

  return res.status(200).json(me);
});

router.use(requireVerifiedEmail);

/**
 * @returns all users.
 */
router.get('/', async (req, res) => {
  const users = await userRepository.findAll();
  res.json(users);
});

/**
 * @returns the accepted friendships of the logged-in user, one FriendSummary each.
 */
router.get('/me/friends', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const friends = await friendshipRepository.findFriends(req.userId);
  return res.status(200).json(friends);
});

router.get('/me/friend-requests', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const requests = await friendshipRepository.findPendingRequests(req.userId);
  return res.status(200).json(requests);
});

router.post('/me/friend-requests/:friendshipId/accept', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const friendship = await friendshipRepository.findById(req.params.friendshipId);
  if (!friendship || friendship.receiverId !== req.userId) {
    return res.status(404).json({ error: 'no such friend request' });
  }
  if (friendship.status !== FriendshipStatus.PENDING) {
    return res.status(409).json({ error: 'friend request already accepted' });
  }

  const senderOnline = isUserOnline(friendship.senderId);
  // const receiverOnline = isUserOnline(friendship.receiverId);

  // io.to(`user:${friendship.senderId}`).emit('friend:status', {
  //   userId: friendship.receiverId,
  //   online: receiverOnline
  // });
  io.to(`user:${friendship.receiverId}`).emit('friend:status', {
    userId: friendship.senderId,
    online: senderOnline,
  });

  const user = await userRepository.findById(friendship.receiverId);
  if (!user) {
    return res.status(404).json({ error: 'user not found' });
  }

  const accepted = await friendshipRepository.updateById(friendship.id, {
    status: FriendshipStatus.ACCEPTED,
  });
  // after the update: the sender refetches as soon as this arrives
  io.to(`user:${friendship.senderId}`).emit('friend:accepted', user);

  return res.status(200).json(friendshipStateFor(req.userId, accepted));
});

router.delete('/me/friendships/:friendshipId', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const friendship = await friendshipRepository.findById(req.params.friendshipId);
  if (!friendship || (friendship.senderId !== req.userId && friendship.receiverId !== req.userId)) {
    return res.status(404).json({ error: 'no such friendship' });
  }

  await friendshipRepository.delete(friendship.id);
  const otherId = friendship.senderId === req.userId ? friendship.receiverId : friendship.senderId;
  io.to(`user:${otherId}`).emit('friend:removed', { userId: req.userId });
  io.to(`user:${req.userId}`).emit('friend:removed', { userId: otherId });
  return res.status(204).end();
});

router.patch('/me/username', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }
  const parsedData = zod.safeParse(changeUsernameSchema, req.body);
  if (!parsedData.success) return sendValidationError(res, parsedData.error);

  const { newUsername } = parsedData.data;

  try {
    const response = await userRepository.updateById(req.userId, {
      username: newUsername,
    });

    return res.status(200).json(response);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') return res.status(409).json({ error: 'username already taken' });
      if (error.code === 'P2025') return res.status(404).json({ error: 'no such user' });
    }
    throw error;
  }
});

router.patch('/me/privateProfile', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'no user provided' });
  }
  const currentUser = await userRepository.findById(req.userId);

  if (!currentUser) {
    return res.status(404).json({ error: 'user not found' });
  }

  const response = await userRepository.updateById(req.userId, {
    privateProfile: !currentUser.privateProfile,
  });

  return res.status(200).json(response);
});

router.post('/me/changePassword', async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'no user provided' });
  const parsedData = zod.safeParse(changePasswordSchema, req.body);
  if (!parsedData.success) return sendValidationError(res, parsedData.error);

  const response = await userRepository.findForAuthById(req.userId);
  if (!response) {
    return res.status(404).json({ error: 'no such user' });
  }

  const { currentPassword, newPassword } = parsedData.data;
  // OAuth-only accounts have no password yet: the session alone lets them set a first one.
  if (
    response.passwordHash !== null &&
    (currentPassword === undefined ||
      !(await bcrypt.compare(currentPassword, response.passwordHash)))
  )
    return res.status(403).json({ error: 'incorrect password' });

  const passwordChangeResponse = await userRepository.updateById(req.userId, {
    passwordHash: await bcrypt.hash(newPassword, 10),
  });
  await authRepository.revokeOtherSessions(req.userId, req.sessionId!);
  return res.status(201).json(passwordChangeResponse);
});

/**
 * @returns the public profile data of specified user
 */
router.get('/:username', async (req, res) => {
  const user = await userRepository.findByUsername(req.params.username);

  if (user === null) {
    res.status(404).json({ error: 'User not found' });
  } else {
    res.json(user);
  }
});

router.get('/:username/stats', async (req, res) => {
  const user = await userRepository.findByUsername(req.params.username);

  if (user === null) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (!(await canViewStats(req.userId, user))) {
    return res.status(403).json({ error: "This user's profile is private." });
  }
  const userStats = await getStatData(user.id);

  return res.json(userStats);
});

/**
 * @returns every achievement, each with the date this user unlocked it (null while still locked)
 */
router.get('/:username/achievements', async (req, res) => {
  const user = await userRepository.findByUsername(req.params.username);

  if (user === null) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (!(await canViewStats(req.userId, user))) {
    return res.status(403).json({ error: "This user's profile is private." });
  }

  const all = await achievementRepository.findAll();
  const unlocked = await achievementRepository.findAchievementsByUserId(user.id);

  const achievements = all.map((achievement) => {
    const match = unlocked.find((entry) => entry.achievementId === achievement.id);
    return { ...achievement, unlockedAt: match ? match.unlockedAt : null };
  });

  return res.json(achievements);
});

router.patch('/me/avatar', avatarUpload, async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "no file in field 'avatar'" });

  let webp: Buffer;
  try {
    webp = await normalizeAvatar(req.file.buffer);
  } catch (err) {
    if (err instanceof InvalidImageError)
      return res.status(400).json({ error: 'PNG, JPEG, or WebP only' });
    throw err;
  }

  const previous = (await userRepository.findById(req.userId!))?.avatarKey;
  const avatarKey = await saveAvatar(webp);
  const user = await userRepository.updateById(req.userId!, { avatarKey });
  if (previous) await deleteAvatar(previous);

  res.json(user);
});

router.delete('/me/avatar', async (req, res) => {
  const me = await userRepository.findById(req.userId!);
  if (!me) return res.status(404).json({ error: 'no such user' });

  const user = await userRepository.updateById(me.id, { avatarKey: null });
  if (me.avatarKey) await deleteAvatar(me.avatarKey);

  res.json(user);
});

type FriendshipState =
  | { status: 'none' }
  | { status: 'pending-sent' | 'pending-received' | 'friends'; friendshipId: string };

function friendshipStateFor(viewerId: string, friendship: Friendship | null): FriendshipState {
  if (!friendship) {
    return { status: 'none' };
  }
  if (friendship.status === FriendshipStatus.ACCEPTED) {
    return { status: 'friends', friendshipId: friendship.id };
  }
  return {
    status: friendship.senderId === viewerId ? 'pending-sent' : 'pending-received',
    friendshipId: friendship.id,
  };
}

router.get('/:username/friendship', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const user = await userRepository.findByUsername(req.params.username);
  if (user === null) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (user.id === req.userId) {
    return res.status(400).json({ error: 'cannot be friends with yourself' });
  }

  const friendship = await friendshipRepository.findByUsers(req.userId, user.id);
  return res.status(200).json(friendshipStateFor(req.userId, friendship));
});

router.post('/:username/friend-request', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const user = await userRepository.findByUsername(req.params.username);
  if (user === null) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (user.id === req.userId) {
    return res.status(400).json({ error: 'cannot be friends with yourself' });
  }

  const existing = await friendshipRepository.findByUsers(req.userId, user.id);
  if (existing) {
    const isReverseRequest =
      existing.status === FriendshipStatus.PENDING && existing.receiverId === req.userId;
    if (!isReverseRequest) {
      return res.status(409).json(friendshipStateFor(req.userId, existing));
    }
    const accepted = await friendshipRepository.updateById(existing.id, {
      status: FriendshipStatus.ACCEPTED,
    });
    return res.status(200).json(friendshipStateFor(req.userId, accepted));
  }

  try {
    const created = await friendshipRepository.create({
      senderId: req.userId,
      receiverId: user.id,
    });
    const sender = await userRepository.findById(req.userId);
    if (sender) {
      io.to(`user:${user.id}`).emit('friend:request', sender);
    }
    return res.status(201).json(friendshipStateFor(req.userId, created));
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return res.status(409).json({ error: 'friend request conflict' });
    }
    throw error;
  }
});

router.post('/me/data/request', async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'No token provided' });
  const result = await startOtp(req.userId, OtpType.CAN_REQUEST_DATA);
  if (result.status === 'error') return res.status(result.code).json({ error: result.error });
  return res.status(200).json({ status: 'success' });
});

router.post('/me/account/delete/request', async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'No token provided' });
  const me = await userRepository.findMe(req.userId);
  if (!me) return res.status(404).json({ error: 'user not found' });
  if (me.role === 'OWNER') {
    return res.status(403).json({ error: "The owner can't be deleted" });
  }
  const result = await startOtp(req.userId, OtpType.CAN_DELETE_ACCOUNT);
  if (result.status === 'error') return res.status(result.code).json({ error: result.error });
  return res.status(200).json({ status: 'success' });
});

router.post('/me/account/delete', async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'No token provided' });
  const code = zod.safeParse(otpSchema, req.body?.code);
  if (code.error) return res.status(400).json({ error: 'invalid OTP' });

  const otpResult = await attemptCode(req.userId, code.data, OtpType.CAN_DELETE_ACCOUNT);
  if (otpResult.status === 'error')
    return res.status(otpResult.code).json({ error: otpResult.error });

  const data = await userRepository.findMe(req.userId);
  if (!data) return res.status(404).json({ error: 'account not found' });

  if (data.role === 'OWNER') {
    return res.status(403).json({ error: "The owner can't be deleted" });
  }
  await deleteAccount(data);
  // the sessions are already gone with the cascade, only the browser's cookie is left
  authRepository.clearSessionCookie(res);
  res.status(200).json({ status: 'success' });

  if (data.email) {
    const { subject, body } = emailNotice['ACCOUNT_DELETED'];
    try {
      await sendMail(data.email, subject, body);
    } catch (error) {
      console.error(error);
    }
  }
});
router.post('/me/data/export', async (req, res) => {
  if (!req.userId) return res.status(401).json({ error: 'No token provided' });
  const code = zod.safeParse(otpSchema, req.body?.code);
  if (code.error) return res.status(400).json({ error: 'invalid OTP' });

  const otpResult = await attemptCode(req.userId, code.data, OtpType.CAN_REQUEST_DATA);
  if (otpResult.status === 'error')
    return res.status(otpResult.code).json({ error: otpResult.error });

  const data = await userRepository.findPersonalData(req.userId);
  if (!data) return res.status(404).json({ error: 'no data to send' });
  const exportName: string = `magicdle-data-${new Date().toISOString().slice(0, 10)}.json`;
  res.set('Content-Disposition', `attachment; filename="${exportName}"`);
  res.set('Content-Type', 'application/json');
  res.status(200).send(JSON.stringify(data, null, 2));
  if (data.email) {
    const { subject, body } = emailNotice['DATA_EXPORTED'];
    try {
      await sendMail(data.email, subject, body);
    } catch (error) {
      console.error(error);
    }
  }
});
export default router;
