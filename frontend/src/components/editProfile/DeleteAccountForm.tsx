import { useState } from 'react'
import { useAuth } from '../../useAuth'
import type { User } from '../../types/user'

type DeleteAccountFormProps = {
    user: User
}

export function DeleteAccountForm({user}: DeleteAccountFormProps) {
    const auth = useAuth()
    const [error, setError] = useState<string | null>(null)

    if (user.role === "OWNER") return null

    async function handleSubmitDeleteAccount(e: React.SubmitEvent<HTMLFormElement>) {
        e.preventDefault()
        if (!window.confirm("Delete your account? This can't be undone.")) return
        setError(null)
        try {
            const response = await fetch("/api/users/me", { method: "DELETE" })
            if (!response.ok) {
                setError("Couldn't delete your account.")
                return
            }
            await auth.logout()
        }
        catch (err) {
            console.error(err)
            setError("Couldn't delete your account.")
        }
    }

    return (
        <form className="border-1 p-3 m-3" onSubmit={handleSubmitDeleteAccount}>
            <p>Delete your account and everything linked to it.</p>
            <button className="btn btn-error btn-sm">Delete my account</button>
            {error && <p className="text-error">{error}</p>}
        </form>
    )
}
