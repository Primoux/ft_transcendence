import { useState } from 'react';
import PasswordField from '../auth/PasswordField';
import ErrorMessage from '../ErrorMessage';
import type { User } from '../../types/user';
import { useAuth } from '../../useAuth';

type ChangePasswordFormProps = { user: User };

export function ChangePasswordForm({ user }: ChangePasswordFormProps) {
  // Closed: one line with a button, like the email and 2FA settings. Open: the form.
  const [open, setOpen] = useState(false);
  const [newPassword, setNewPassword] = useState<string>('');
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const auth = useAuth();
  // Discord accounts have no password yet: they set a first one, without a "current" one.
  // `!== false` and not `=== true`: if the info is missing, ask for it like before.
  const hasPassword = user.hasPassword !== false;

  // Closing unmounts the fields: next time they're new, empty and not red.
  function close() {
    setOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setNewPasswordConfirmation('');
    setError(null);
  }

  async function handleSubmitPassword(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // the browser checks each field's length, not that both fields match: same check as register
    if (newPassword !== newPasswordConfirmation) {
      setError('Passwords must match');
      return;
    }
    setError(null);
    try {
      setLoading(true);
      const response = await fetch(`/api/users/me/changePassword`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // undefined is left out of the JSON: the backend's schema has it optional
          currentPassword: hasPassword ? currentPassword : undefined,
          newPassword,
          newPasswordConfirmation,
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(
          body.error ||
            body.fieldErrors?.newPassword?.[0] ||
            body.fieldErrors?.newPasswordConfirmation?.[0] ||
            'unknown error',
        );
      } else {
        close();
        setInfo(hasPassword ? 'Password changed.' : 'Password set.');
        await auth.refreshUser(); // hasPassword is now true: the form switches to "change"
      }
    } catch (err) {
      setError('Could not reach the server');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold">Password</h3>
          <p className="text-sm opacity-70">
            {hasPassword
              ? 'Changing it logs you out of your other devices.'
              : 'You signed up with Discord: set a password to also log in with your username.'}
          </p>
        </div>
        {!open && (
          <button
            type="button"
            className="btn btn-sm btn-outline shrink-0"
            onClick={() => {
              setInfo(null);
              setOpen(true);
            }}
          >
            {hasPassword ? 'Change' : 'Set'}
          </button>
        )}
      </div>

      {open && (
        <form className="flex flex-col gap-3" onSubmit={handleSubmitPassword}>
          {hasPassword && (
            <PasswordField
              id="current password"
              label="Current password"
              value={currentPassword}
              placeholder=""
              autoComplete="current-password"
              onChange={setCurrentPassword}
            />
          )}
          <PasswordField
            id="new password"
            label="New password"
            value={newPassword}
            placeholder=""
            autoComplete="new-password"
            onChange={setNewPassword}
            minLength={8}
            maxLength={64}
            hint="Must be 8 to 64 characters"
          />
          <PasswordField
            id="confirm new password"
            label="Confirm new password"
            value={newPasswordConfirmation}
            placeholder=""
            autoComplete="new-password"
            onChange={setNewPasswordConfirmation}
            minLength={8}
            maxLength={64}
            hint="Passwords must match"
            mismatchError={
              newPasswordConfirmation && newPassword !== newPasswordConfirmation
                ? 'Passwords must match'
                : undefined
            }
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
