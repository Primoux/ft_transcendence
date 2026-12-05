import { useState } from 'react';
import type { User } from '../../types/user';
import { useAuth } from '../../useAuth';
import { Avatar } from '../Avatar';
import ErrorMessage from '../ErrorMessage';

const MAX_BYTES = 2 * 1024 * 1024; // same limit as the backend; checked here only to fail fast

export function ChangeAvatarForm({ user }: { user: User }) {
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const auth = useAuth();

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // so picking the same file again still triggers onChange
    if (!file) return;
    if (file.size > MAX_BYTES) return setMessage('Image must be 2 MB or less');

    const form = new FormData();
    form.append('avatar', file);
    try {
      setLoading(true);
      const response = await fetch('/api/users/me/avatar', { method: 'PATCH', body: form });
      if (!response.ok) setMessage((await response.json()).error ?? 'unknown error');
      else {
        setMessage(null);
        await auth.refreshUser();
      }
    } catch (err) {
      console.error(err);
      setMessage('Could not reach the server');
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove() {
    if (!window.confirm('Remove your avatar?')) return;
    try {
      setLoading(true);
      const response = await fetch('/api/users/me/avatar', { method: 'DELETE' });
      if (!response.ok) setMessage((await response.json()).error ?? 'unknown error');
      else {
        setMessage(null);
        await auth.refreshUser();
      }
    } catch (err) {
      console.error(err);
      setMessage('Could not reach the server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-5">
      <Avatar
        user={user}
        className="h-20 w-20 ring-2 ring-primary ring-offset-2 ring-offset-base-100"
      />
      <div className="flex flex-col gap-2">
        <div>
          <h3 className="font-semibold">Avatar</h3>
          <p className="text-sm opacity-70">PNG, JPEG or WebP, 2 MB max.</p>
        </div>
        <div className="flex gap-2">
          {/* A <label> wrapping a hidden input: clicking the "button" opens the file picker. */}
          <label className={`btn btn-sm btn-outline ${loading ? 'btn-disabled' : ''}`}>
            {loading ? 'Saving…' : 'Change avatar'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleChange}
              disabled={loading}
            />
          </label>
          {/* nothing to remove when the default avatar is shown */}
          {user.avatarKey && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleRemove}
              disabled={loading}
            >
              Remove
            </button>
          )}
        </div>
        <ErrorMessage message={message} />
      </div>
    </div>
  );
}
