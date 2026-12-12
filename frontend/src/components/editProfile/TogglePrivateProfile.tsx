import { useAuth } from '../../useAuth';
import type { User } from '../../types/user';

type TogglePrivateProfileProps = {
  user: User;
};
export function TogglePrivateProfile({ user }: TogglePrivateProfileProps) {
  const auth = useAuth();

  // No <form> anymore: the switch itself calls this when clicked.
  async function handleToggle() {
    try {
      const response = await fetch(`/api/users/me/privateProfile`, {
        method: 'PATCH',
      });
      if (response.ok) {
        await auth.refreshUser();
      }
    } catch (err) {
      console.log(err);
    }
  }

  return (
    <label className="flex items-center justify-between gap-4 cursor-pointer">
      <div>
        <h3 className="font-semibold">Private profile</h3>
        <p className="text-sm opacity-70">
          Your stats are currently visible to{' '}
          <strong>{user.privateProfile ? 'you and your friends only' : 'everyone'}</strong>.
        </p>
      </div>
      {/* checked comes from the user, not local state: it flips once the backend agreed */}
      <input
        type="checkbox"
        className="toggle toggle-primary"
        checked={user.privateProfile}
        onChange={handleToggle}
      />
    </label>
  );
}
