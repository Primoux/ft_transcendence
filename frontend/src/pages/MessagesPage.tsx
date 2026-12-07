// import { useEffect, useState, useRef } from "react";
// import { useParams } from "react-router";
// import type { FormEvent } from 'react';
// import type { Message } from "../types/messages";
// import { useAuth } from "../useAuth";
// import { socket } from "../socket";
// import type { User } from "../types/user";
// import { MessageInput } from "../components/messages/MessageInput";


// export function MessagesPage() {
// 	const { username } = useParams();
// 	const { authState } = useAuth();
//   	const userId = authState?.user?.id;
//  	const [friend, setFriend] = useState<User | null>(null);
// 	const [messages, setMessages] = useState<Message[]>([]);
//  	const [input, setInput] = useState('');
// 	const msgRef = useRef<HTMLDivElement>(null);

// 	useEffect(() => {
// 		if (!username || !userId) {
// 			return ;
// 		}

// 		const friendName = username;
// 		const controller = new AbortController();
// 		async function getMessages() {
// 			try {
// 				const response = await fetch(`/api/messages/with/${encodeURIComponent(friendName)}`, {
// 					credentials: 'include',
// 					signal: controller.signal
// 				});
// 				if (!response.ok) {
// 					throw new Error("Error getting messages");
// 				}

// 				const data = await response.json();
// 				setFriend(data.user);
// 				setMessages(data.messages);
// 			} catch (error) {
// 				if (controller.signal.aborted) {
// 					return ;
// 				}
// 				console.error("Error getting messages: ", error);
// 				return ;
// 			}
// 		}
// 		getMessages();

// 		return () => {
// 			controller.abort();
// 		}
// 	}, [username, userId]);

// 	useEffect(() => {
// 		msgRef.current?.scrollIntoView({ behavior: "smooth" });
// 	}, [messages]);

// 	useEffect(() => {
// 		if (!friend) {
// 			return ;
// 		}
// 		const friendId = friend.id;

// 		function newMessage(message: Message) {
// 			if (message.senderId !== friendId) {
// 				return ;
// 			}
// 			setMessages((prev) => {
// 				if (prev.some((msg) => msg.id === message.id)) {
// 					return prev;
// 				}
// 				return [...prev, message];
// 			});
// 		}
// 		socket.on('message:new', newMessage);

// 		return () => {
// 			socket.off('message:new', newMessage);
// 		}
// 	}, [friend]);

// 	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
// 		event.preventDefault();
		
// 		if (!username || !userId || !input.trim()) {
// 			return ;
// 		}

// 		try {
// 			const response = await fetch(`/api/messages/with/${encodeURIComponent(username)}`, {
// 				method: 'POST',
// 				credentials: 'include',
// 				headers: { 'Content-Type': 'application/json' },
// 				body: JSON.stringify({ content: input.trim() }),
// 			});
// 			if (!response.ok) {
// 				console.error('Error fetching /api/messages:', response.status);
// 				return;
// 			}

// 			const data = await response.json();

// 			// setMessages((prev) => [...prev, data.message]);
// 			setMessages((prev) => {
// 				if (prev.some((msg) => msg.id === data.message.id)) {
// 					return prev;
// 				}
// 				return [...prev, data.message]
// 			});
// 			setInput('');
// 		} catch (error) {
// 			console.error('Error in message handleSubmit: ', error);
// 		}
// 	}

// 	if (!userId) {
// 		return null;
// 	}

// 	return (
// 		<main className="w-full max-w-[50rem] w-[78dvw] h-[80dvh] mx-auto flex flex-col">
// 			<h2 className="text-lg font-semibold border-b border-base-300 pb-1 mb-4">
// 				Messages with {username}
// 			</h2>
// 			<ul className="w-full h-full overflow-y-auto p-2">
// 				{ messages.map((msg) => {
// 					const isSender = userId === msg.senderId;
// 					return (
// 						<li key={msg.id} className={`chat ${isSender ? "chat-end" : "chat-start"}`}>
// 							<div ref={msgRef} className={`break-all chat-bubble ${isSender ? "chat-bubble-primary" : "chat-bubble-secondary"}`}>
// 								{msg.content}
// 							</div>
// 						</li>
// 					);
// 				})}
// 			</ul>
// 			<MessageInput input={input} setInput={setInput} sendMessage={handleSubmit} />
// 		</main>
// 	);
// }

import { useParams } from "react-router";
import { Conversation } from "../components/messages/Conversation";

export function MessagesPage() {
	const { username } = useParams();
	
	if (!username) {
		return null;
	}
	return (
		<Conversation key={username} username={username} />
	);

}

export default MessagesPage;