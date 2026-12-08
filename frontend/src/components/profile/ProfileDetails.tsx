import type { ReactNode } from 'react';
import type { User } from '../../types/user';
import { Avatar } from '../Avatar';

type ProfileSectionProps = { userToView: User; children?: ReactNode };

export function ProfileDetails({ userToView, children }: ProfileSectionProps) {
  const registerDate = new Date(userToView.createdAt);
  const dateStr = registerDate.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });

  return (
    <>
      <div className="flex items-center gap-4">
        <Avatar user={userToView} />
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="font-beleren text-xl wrap-anywhere sm:text-2xl">{`@${userToView.username}`}</h2>
          {children}
        </div>
      </div>
      <p>member since : {dateStr} </p>
    </>
  );
}
