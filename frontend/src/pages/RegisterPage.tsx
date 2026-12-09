import { useState } from 'react';
import { Link } from 'react-router';
import AuthLayout from '../components/auth/AuthLayout';
import TextField from '../components/auth/TextField';
import PasswordField from '../components/auth/PasswordField';
import SubmitButton from '../components/auth/SubmitButton';
import ErrorMessage from '../components/ErrorMessage';
import DiscordButton from '../components/auth/DiscordButton';
import { User as UserIcon, KeyRound, Mail } from 'lucide-react';
import { useAuth } from '../useAuth';

export default function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const auth = useAuth();

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password !== passwordConfirmation) {
      setErrorMsg('Passwords must match');
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    const response = await auth.register({ username, email, password, passwordConfirmation });

    if (response.status === 'error') {
      setErrorMsg(response.error);
    }

    setLoading(false);
  }

  const subtitle = (
    <>
      Already have an account?{' '}
      <Link to="/login" className="underline">
        Log in
      </Link>
    </>
  );

  return (
    <AuthLayout title="Create an account" subtitle={subtitle} onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">
        <TextField
          id="username"
          label="Username"
          value={username}
          onChange={setUsername}
          placeholder="Username"
          autoComplete="username"
          icon={<UserIcon className="h-[1em] opacity-50" />}
          minLength={3}
          maxLength={15}
          hint="3 to 15 letters, digits or underscores"
        />
        <TextField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          icon={<Mail className="h-[1em] opacity-50" />}
          hint="We'll send you a code to confirm it"
        />
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={setPassword}
          placeholder="Password"
          autoComplete="new-password"
          icon={<KeyRound className="h-[1em] opacity-50" />}
          minLength={8}
          maxLength={64}
          hint="Must be 8 to 64 characters"
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          value={passwordConfirmation}
          onChange={setPasswordConfirmation}
          placeholder="Confirm password"
          autoComplete="new-password"
          icon={<KeyRound className="h-[1em] opacity-50" />}
          minLength={8}
          maxLength={64}
          hint="Passwords must match"
          mismatchError={
            passwordConfirmation && password !== passwordConfirmation
              ? 'Passwords must match'
              : undefined
          }
        />
      </div>

      <p className="text-sm opacity-70">
        By creating an account, you accept the{' '}
        <Link to="/terms" className="whitespace-nowrap underline">
          Terms of Service
        </Link>{' '}
        and the{' '}
        <Link to="/privacy" className="whitespace-nowrap underline">
          Privacy Policy
        </Link>
        .
      </p>
      <SubmitButton loading={loading} label="Create account" loadingLabel="Creating account…" />
      <DiscordButton label="Sign up with Discord" />
      <ErrorMessage message={errorMsg} />
    </AuthLayout>
  );
}
