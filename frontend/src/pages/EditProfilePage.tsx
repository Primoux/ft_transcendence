import type { User } from '../types/user'
import { ChangeUsernameForm } from '../components/editProfile/ChangeUsernameForm'
import { ChangePasswordForm } from "../components/editProfile/ChangePasswordForm"
import { TogglePrivateProfile } from "../components/editProfile/TogglePrivateProfile"
import { ChangeAvatarForm } from '../components/editProfile/ChangeAvatarForm'
import { ChangeEmailForm } from '../components/editProfile/ChangeEmailForm'
import { TwoFactorToggle } from '../components/editProfile/TwoFactorToggle'
import { DeleteAccountForm } from '../components/editProfile/DeleteAccountForm'
import { ExportDataForm } from '../components/editProfile/ExportDataForm'

type editProfileProps = {
    user: User
}

function EditProfilePage({user}: editProfileProps) {

    return (
        <>
            <ChangeAvatarForm user={user} />
            <ChangeUsernameForm user={user}/>
            <ChangePasswordForm />
            <ChangeEmailForm user={user} />
            <TwoFactorToggle user={user} />
            <TogglePrivateProfile user={user}/>
            <ExportDataForm />
            <DeleteAccountForm user={user} />
        </>
        )
}

export default EditProfilePage