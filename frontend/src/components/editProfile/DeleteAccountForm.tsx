import { useState } from 'react'
import { useAuth } from '../../useAuth'
import type { User } from '../../types/user'
import CodeForm from '../auth/CodeForm'
import FormError from '../auth/FormError'

type DeleteAccountFormProps = {
    user: User
}

// "idle": shows the button. "confirm": a code was mailed, waiting for it.
type Step = "idle" | "confirm"

export function DeleteAccountForm({ user }: DeleteAccountFormProps) {
    const auth = useAuth()
    const [step, setStep] = useState<Step>("idle")
    const [error, setError] = useState<string | null>(null)

    // The backend refuses anyway: don't show a button that can only fail.
    if (user.role === "OWNER") return null

    async function requestCode(): Promise<string | null> {
        try {
            const response = await fetch("/api/users/me/account/delete/request", { method: "POST" })
            const body = await response.json()
            if (!response.ok) return body.error
            return null
        } catch (error) {
            console.error(error)
            return "could not reach the server"
        }
    }

    async function confirm(code: string): Promise<string | null> {
        try {
            const response = await fetch("/api/users/me/account/delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code }),
            })
            const body = await response.json()
            if (!response.ok) return body.error
            // The account and its sessions are gone: logout() only resets the local state
            // (and the backend's logout answers 200 even without a valid session).
            await auth.logout()
            return null
        } catch (error) {
            console.error(error)
            return "could not reach the server"
        }
    }

    async function handleStart() {
        setError(null)
        const err = await requestCode()
        if (err) setError(err)
        else setStep("confirm")
    }

    return (
        <div className="border-1 p-3 m-3 flex flex-col gap-2">
            <p>Delete your account and everything linked to it.</p>
            {step === "idle" ? (
                <button type="button" className="btn btn-error btn-sm" onClick={handleStart}>
                    Delete my account
                </button>
            ) : (
                <>
                    <p>We emailed you a code. Enter it to <strong>permanently</strong> delete your account. This can't be undone.</p>
                    <CodeForm onSubmit={confirm} onResend={requestCode} submitLabel="Delete my account" />
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep("idle")}>
                        Cancel
                    </button>
                </>
            )}
            <FormError message={error} />
        </div>
    )
}
