import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import type { User } from '../types/user';
import { ChangeUsernameForm } from '../components/editProfile/ChangeUsernameForm';
import { ChangePasswordForm } from '../components/editProfile/ChangePasswordForm';
import { TogglePrivateProfile } from '../components/editProfile/TogglePrivateProfile';
import { ChangeAvatarForm } from '../components/editProfile/ChangeAvatarForm';
import { ChangeEmailForm } from '../components/editProfile/ChangeEmailForm';
import { TwoFactorToggle } from '../components/editProfile/TwoFactorToggle';
import { DeleteAccountForm } from '../components/editProfile/DeleteAccountForm';
import { ExportDataForm } from '../components/editProfile/ExportDataForm';

type editProfileProps = {
  user: User;
};

type SectionProps = {
  title: string;
  danger?: boolean; // red border, for the irreversible actions
  children: ReactNode;
};

// One card per group of settings. The forms inside only bring their content:
// the border, padding and spacing all come from here.
function Section({ title, danger = false, children }: SectionProps) {
  return (
    <section
      className={`card bg-base-100 border shadow-xl ${danger ? 'border-error' : 'border-base-300'}`}
    >
      <div className="card-body">
        <h2 className={`card-title font-beleren-sc ${danger ? 'text-error' : ''}`}>{title}</h2>
        {/* divide-y: a thin line between each setting. "*:" applies to every direct child:
            vertical padding around each setting, none below the last one. */}
        <div className="flex flex-col divide-y divide-base-300 *:py-4 *:last:pb-0">{children}</div>
      </div>
    </section>
  );
}

function EditProfilePage({ user }: editProfileProps) {
  return (
    <div className="flex flex-col gap-6 w-full max-w-2xl">
      <div>
        <Link to={`/users/${user.username}`} className="btn btn-ghost btn-sm -ml-2 mb-2 gap-1">
          <ArrowLeft className="h-[1em]" />
          Back to profile
        </Link>
        <h1 className="font-beleren-sc text-3xl font-bold">Account settings</h1>
        <p className="font-matrix opacity-70">Manage your profile, security and data.</p>
      </div>

      <Section title="Profile">
        <ChangeAvatarForm user={user} />
        <ChangeUsernameForm user={user} />
      </Section>

      <Section title="Security">
        <ChangeEmailForm user={user} />
        <ChangePasswordForm user={user} />
        <TwoFactorToggle user={user} />
      </Section>

      <Section title="Privacy & data">
        <TogglePrivateProfile user={user} />
        <ExportDataForm />
      </Section>

      {user.role !== 'OWNER' && (
        <Section title="Danger zone" danger>
          <DeleteAccountForm user={user} />
        </Section>
      )}
    </div>
  );
}

export default EditProfilePage;
