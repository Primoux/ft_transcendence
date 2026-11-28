import { useEffect, useState } from "react"
import type { Role, User } from "../types/user"
import { useAuth } from "../useAuth"
import { Avatar } from "../components/Avatar"

// same ranking as the backend: staff can rename or remove the avatar of someone strictly below them
const rank: Record<Role, number> = { USER: 0, MODERATOR: 1, ADMIN: 2, OWNER: 3 }

function AdminPage() {
    const me = useAuth().authState.user
    // same rules as the backend, for changing a role and deleting an account:
    // moderators can do neither, and only the owner can manage admins
    const canChangeRoles = me?.role === "ADMIN" || me?.role === "OWNER"
    const canManageAdmins = me?.role === "OWNER"

    function canManage(user: User) {
        if (!canChangeRoles) return false
        if (user.role === "OWNER") return false
        if (user.id === me?.id) return false
        if (user.role === "ADMIN" && !canManageAdmins) return false
        return true
    }

    function outranks(user: User) {
        if (!me?.role) return false
        return rank[me.role] > rank[user.role ?? "USER"]
    }
    const [users, setUsers] = useState<User[]>([])
    const [error, setError] = useState(false)
    // one message for every action of the table: the last one that failed
    const [actionError, setActionError] = useState<string | null>(null)
    const [search, setSearch] = useState("")

    useEffect(() => {
        async function fetchUsers() {
            try {
                const response = await fetch("/api/admin/users")
                if (!response.ok) {
                    setError(true)
                    return
                }
                setUsers(await response.json())
            }
            catch (err) {
                console.error(err)
                setError(true)
            }
        }
        fetchUsers()
    }, [])

    async function changeRole(userId: string, role: Role) {
        setActionError(null)
        try {
            const response = await fetch(`/api/admin/users/${userId}/role`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role }),
            })
            if (!response.ok) {
                setActionError("Couldn't change the role.")
                return
            }
            replaceUser(await response.json())
        }
        catch (err) {
            console.error(err)
            setActionError("Couldn't change the role.")
        }
    }

    // replace only the changed user, keep the others as they are
    function replaceUser(updated: User) {
        setUsers((users) => users.map((user) => user.id === updated.id ? updated : user))
    }

    async function deleteUser(user: User) {
        if (!window.confirm(`Delete ${user.username}'s account? This can't be undone.`)) return
        setActionError(null)
        try {
            const response = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" })
            if (!response.ok) {
                setActionError("Couldn't delete the account.")
                return
            }
            // the backend answers 204 with no body: just drop the user from the list
            setUsers(users.filter((other) => other.id !== user.id))
        }
        catch (err) {
            console.error(err)
            setActionError("Couldn't delete the account.")
        }
    }

    async function resetUsername(user: User) {
        if (!window.confirm(`Reset ${user.username}'s username to a random "user..." one?`)) return
        setActionError(null)
        try {
            const response = await fetch(`/api/admin/users/${user.id}/username`, { method: "PATCH" })
            if (!response.ok) {
                setActionError("Couldn't reset the username.")
                return
            }
            replaceUser(await response.json())
        }
        catch (err) {
            console.error(err)
            setActionError("Couldn't reset the username.")
        }
    }

    async function removeAvatar(user: User) {
        if (!window.confirm(`Remove ${user.username}'s avatar?`)) return
        setActionError(null)
        try {
            const response = await fetch(`/api/admin/users/${user.id}/avatar`, { method: "DELETE" })
            if (!response.ok) {
                setActionError("Couldn't remove the avatar.")
                return
            }
            replaceUser(await response.json())
        }
        catch (err) {
            console.error(err)
            setActionError("Couldn't remove the avatar.")
        }
    }

    return (
        <div className="flex flex-col gap-4 w-full max-w-3xl">
            <h1 className="card font-beleren text-3xl">Admin</h1>

            <input
                type="search"
                className="input input-sm"
                placeholder="Search a username"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />

            {error && <p>Error while loading users.</p>}
            {actionError && <p>{actionError}</p>}

            <table className="table">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {users.filter((user) => user.username.includes(search.trim().toLowerCase())).map((user) => (
                        <tr key={user.id}>
                            <td>
                                <div className="flex items-center gap-2">
                                    <Avatar user={user} className="h-8 w-8" />
                                    {user.username}
                                </div>
                            </td>
                            <td>
                                {!canManage(user) ? user.role : (
                                    <select
                                        className="select select-sm"
                                        value={user.role}
                                        onChange={(e) => changeRole(user.id, e.target.value as Role)}
                                    >
                                        <option value="USER">USER</option>
                                        <option value="MODERATOR">MODERATOR</option>
                                        {canManageAdmins && <option value="ADMIN">ADMIN</option>}
                                    </select>
                                )}
                            </td>
                            <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                            <td>
                                <div className="flex gap-2">
                                    {outranks(user) && (
                                        <button className="btn btn-sm" onClick={() => resetUsername(user)}>
                                            Reset username
                                        </button>
                                    )}
                                    {outranks(user) && user.avatarKey && (
                                        <button className="btn btn-sm" onClick={() => removeAvatar(user)}>
                                            Remove avatar
                                        </button>
                                    )}
                                    {canManage(user) && (
                                        <button className="btn btn-error btn-sm" onClick={() => deleteUser(user)}>
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export default AdminPage
