import { userRepository } from '../data/repositories/index.ts';
import { deleteAvatar } from './avatars.ts';

export async function deleteAccount(user: { id: string; avatarKey: string | null }) {
  await userRepository.deleteById(user.id);
  if (user.avatarKey) await deleteAvatar(user.avatarKey);
}
