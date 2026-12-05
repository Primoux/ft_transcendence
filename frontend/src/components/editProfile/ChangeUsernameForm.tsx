import { useState } from 'react';
import TextField from '../auth/TextField';
import ErrorMessage from '../ErrorMessage';
import type { User } from '../../types/user';
import { useAuth } from '../../useAuth';

type ChangeUsernameFormProps = { user: User };
export function ChangeUsernameForm({ user }: ChangeUsernameFormProps) {
  // Closed: one line with a button, like the other settings. Open: the form.
  const [open, setOpen] = useState(false);
  const [newUsername, setNewUsername] = useState<string>(user.username);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const auth = useAuth();

  function start() {
    setNewUsername(user.username); // start from the current one, it may have changed since
    setInfo(null);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setError(null);
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      setLoading(true);
      const response = await fetch(`/api/users/me/username`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newUsername }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error || body.fieldErrors?.newUsername?.[0] || 'unknown error');
      } else {
        close();
        setInfo('Username changed.');
        await auth.refreshUser(); // the username is shown elsewhere (profile link, header)
      }
    } catch (err) {
      console.error(err);
      setError('Could not reach the server');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold">Username</h3>
          <p className="text-sm opacity-70">@{user.username}</p>
        </div>
        {!open && (
          <button type="button" className="btn btn-sm btn-outline shrink-0" onClick={start}>
            Change
          </button>
        )}
      </div>

      {open && (
        <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
          <TextField
            id="new-username"
            label="New username"
            value={newUsername}
            placeholder="jace_beleren"
            autoComplete="username"
            onChange={setNewUsername}
            minLength={3}
            maxLength={15}
            hint="3 to 15 letters, digits or underscores"
          />
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={loading}>
              {loading ? 'Saving…' : 'Save'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={close}>
              Cancel
            </button>
          </div>
          <ErrorMessage message={error} />
        </form>
      )}

      {info && <p className="text-sm text-success">{info}</p>}
    </div>
  );
}
