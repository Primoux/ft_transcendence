import { sendMail } from "./mailer.ts";

/**
 * Tells a user that staff reset their username, so they know what to log in with.
 * Never throws: the rename is already done, a mail that doesn't leave must not undo it.
 */
export async function notifyUsernameReset(to: string, newUsername: string) {
    try {
        await sendMail(
            to,
            "Your username was changed",
            `A moderator reset your username. Your new username is: ${newUsername}\n\nYou can change it from your profile settings.`,
        )
    } catch (err) {
        console.error(err)
    }
}
