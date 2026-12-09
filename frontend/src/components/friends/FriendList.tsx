import type { ReactNode } from 'react';
import { Link } from 'react-router';
import Panel from '../Panel';
import { Avatar } from '../Avatar';
import { useSocket } from '../../SocketContext';
import FriendStats from './FriendStats';
import { MessageSquareMore } from 'lucide-react';

export type Friend = {
  id: string;
  username: string;
  avatarKey: string | null;
  presence: 'online' | 'offline';
};

function FriendList({ friends, children }: { friends: Friend[]; children?: ReactNode }) {
  const { onlineFriends } = useSocket();

  return (
    <Panel className="w-full">
      <div className="card-body">
        <h2 className="card-title font-beleren-sc">Friends</h2>
        {children}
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
                  <Link
                    to={`/messages/${encodeURIComponent(friend.username)}`}
                    className="ml-auto btn btn-ghost btn-circle"
                  >
                    <MessageSquareMore size={20} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Panel>
  );
}

export default FriendList;
