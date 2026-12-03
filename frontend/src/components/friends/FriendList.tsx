import { Link } from 'react-router';
import { Avatar } from '../Avatar';
import { usePresence } from '../../SocketContext';
import FriendStats from './FriendStats';

export type Friend = {
  id: string;
  username: string;
  avatarKey: string | null;
  presence: 'online' | 'offline';
};

function FriendList({ friends }: { friends: Friend[] }) {
  const { onlineFriends } = usePresence();

  return (
    <div className="card bg-base-100 border border-base-300 w-full max-w-sm">
      <div className="card-body">
        <h2 className="card-title font-beleren-sc">Friends</h2>
        {friends.length === 0 ? (
          <p className="text-base-content/60">No friends yet.</p>
        ) : (
          <ul className="list">
            {friends.map((friend) => {
              const presence = onlineFriends.has(friend.id) ? 'online' : 'offline';
              return (
                <li key={friend.id} className="list-row items-center">
                  <Avatar user={friend} className="h-8 w-8" presence={presence} />
                  <div className="flex flex-col">
                    <Link
                      to={`/users/${encodeURIComponent(friend.username)}`}
                      className="link link-hover"
                    >
                      {friend.username}
                    </Link>
                    <div className="text-xs text-base-content/60">
                      <FriendStats username={friend.username} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default FriendList;
