import * as zod from 'zod';
import { DEFAULT_LEADERBOARD_LIMIT, MAX_LEADERBOARD_LIMIT } from '../../services/leaderboard.ts';
import {
  DEFAULT_MESSAGES_LIMIT,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES_LIMIT,
} from '../../services/messages.ts';

const minUsernameLength = 3;
const maxUsernameLength = 15;

const minPasswordLength = 8;
const maxPasswordLength = 64;

// Usernames are stored and compared lowercased, so "Kiba" and "kiba" are the same account.
// The character set keeps them safe in URLs (/users/:username) and free of lookalike Unicode.
export const usernameSchema = zod
  .string()
  .trim()
  .toLowerCase()
  .min(minUsernameLength, `Username must be at least ${minUsernameLength} characters`)
  .max(maxUsernameLength, `Username must be at most ${maxUsernameLength} characters`)
  .regex(/^[a-z0-9_]+$/, 'Only letters, digits and underscores');

const passwordSchema = zod
  .string()
  .min(minPasswordLength, `Password must be at least ${minPasswordLength} characters`)
  .max(maxPasswordLength, `Password must be at most ${maxPasswordLength} characters`);
export const emailSchema = zod
  .string()
  .trim()
  .toLowerCase()
  .pipe(zod.email('Invalid email address'));
export const otpSchema = zod
  .string()
  .trim()
  .regex(/^\d{6}$/);

export const registerSchema = zod
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    passwordConfirmation: zod.string(),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: 'Passwords do not match',
    path: ['passwordConfirmation'],
  });

export const loginSchema = zod.object({
  username: zod.string().trim().toLowerCase(),
  password: zod.string(),
});

export const changeUsernameSchema = zod.object({
  newUsername: usernameSchema,
});

export const changePasswordSchema = zod
  .object({
    currentPassword: zod.string().optional(), // absent for OAuth-only accounts setting their first password
    newPassword: passwordSchema,
    newPasswordConfirmation: zod.string(),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirmation, {
    message: 'Passwords do not match',
    path: ['newPasswordConfirmation'],
  });

// OWNER is left out on purpose: there is only one owner and nobody can be promoted to it.
export const changeRoleSchema = zod.object({
  role: zod.enum(['USER', 'MODERATOR', 'ADMIN']),
});

export const guessSchema = zod.object({
  session: zod.string().nonempty(),
  card: zod.string().nonempty(),
});

export const dailyLeaderboardQuerySchema = zod.object({
  date: zod.iso
    .date('invalid date format, expected YYYY-MM-DD')
    .transform((val) => new Date(val))
    .default(() => new Date()),
  limit: zod.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_LEADERBOARD_LIMIT)
    .default(DEFAULT_LEADERBOARD_LIMIT),
});

export const dailyCardQuerySchema = zod.object({
  date: zod.iso.date('invalid date format, expected YYYY-MM-DD').transform((val) => new Date(val)),
});

export const allTimeLeaderboardQuerySchema = zod.object({
  limit: zod.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_LEADERBOARD_LIMIT)
    .default(DEFAULT_LEADERBOARD_LIMIT),
});

export const getConversationQuerySchema = zod.object({
  limit: zod.coerce.number().int().min(1).max(MAX_MESSAGES_LIMIT).default(DEFAULT_MESSAGES_LIMIT),
  cursor: zod.string().min(1).optional(),
});

export const sendMessageBodySchema = zod.object({
  content: zod
    .string()
    .max(MAX_MESSAGE_LENGTH)
    .refine((val) => val.trim().length > 0, {
      message: 'Message content cannot be empty',
    }),
});
