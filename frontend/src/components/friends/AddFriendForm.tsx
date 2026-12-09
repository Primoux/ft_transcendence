import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import ErrorMessage from '../ErrorMessage';
import { api } from '../../api';
import type { FriendshipState } from '../../types/friendship';

function AddFriendForm({ onAccepted }: { onAccepted: () => void }) {
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = username.trim().toLowerCase();
    if (!target) {
      return;
    }

    setError(null);
    setInfo(null);
    setBusy(true);
    const response = await api<FriendshipState>(
      `/api/users/${encodeURIComponent(target)}/friend-request`,
      { method: 'POST' },
    );
    setBusy(false);

    if (response.ok) {
      // they had already sent us a request: the backend accepted it instead
      if (response.data.status === 'friends') {
        setInfo(`You are now friends with ${target}.`);
        onAccepted();
      } else {
        setInfo(`Friend request sent to ${target}.`);
      }
      setUsername('');
    } else if (response.status === 404) {
      setError('User not found.');
    } else if (response.status === 409) {
      setError('Already friends, or a request is pending.');
    } else {
      setError(response.error);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex gap-2">
        <label className="input w-full">
          <UserPlus className="h-4 w-4 opacity-50" aria-hidden="true" />
          <input
            type="search"
            className="[&::-webkit-search-cancel-button]:appearance-none"
            autoComplete="off"
            placeholder="Player name"
            maxLength={15}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy || !username.trim()}>
          Add
        </button>
      </div>
      {/* one line kept even when empty, so the card doesn't grow when a message shows */}
      <div className="mt-1 min-h-5">
        <ErrorMessage size="sm" message={error} />
        {info && <p className="text-sm text-success">{info}</p>}
      </div>
    </form>
  );
}

export default AddFriendForm;
