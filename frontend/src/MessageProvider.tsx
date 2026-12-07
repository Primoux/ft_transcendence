// import { useState, useEffect, useRef } from 'react';
// import { type SocketProviderProps, SocketContext } from './SocketContext';
// import { useAuth } from './useAuth';
// import { socket } from './socket';
// import { toast } from 'sonner';
// import { useNavigate } from 'react-router';
// import { Avatar } from './components/Avatar';
// // import type { User } from './types/user';
// import type { Message } from './types/messages';

// export function SocketProvider({ children }: SocketProviderProps) {
//   const { authState } = useAuth();
//   const userId = authState.authStatus === 'logged-in' ? authState.user.id : null;
//   const [messages, setMessages] = useState<Message[]>([]);
//   const navigate = useNavigate();
//   const navRef = useRef(navigate);

//   useEffect(() => {
// 	navRef.current = navigate;
//   }, [navigate]);

//   useEffect(() => {
// 	if (!userId) {
// 	  socket.disconnect();
// 	  return;
// 	}

// 	function newMessage(msg: Message) {
// 	  setMessages((prev) => [...prev, msg]);
// 	  toast.info(
// 		<div className="flex items-center gap-1">
// 		  <button
// 			className="flex items-center gap-1 link link-hover font-bold"
// 			onClick={() => navRef.current(`/users/${encodeURIComponent(msg.sender.username)}`)}
// 		  >
// 			<Avatar user={msg.sender} className="h-6 w-6" />
// 			{msg.sender.username}
// 		  </button>
// 		  {' send you a message'}
// 		</div>,
// 	  );
// 	}

// 	socket.on('message:new', newMessage);

// 	socket.connect();
// 	return () => {
// 	socket.off('message:new', newMessage);

// 	  socket.disconnect();
// 	};
//   }, [userId]);

//   return (
// 	<SocketContext.Provider value={{ ???: ??? }}>
// 	  {children}
// 	</SocketContext.Provider>
//   );
// }
