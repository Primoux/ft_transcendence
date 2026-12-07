import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router";
import type { FormEvent } from 'react';
import type { Message } from "../types/messages";
import { useAuth } from "../useAuth";
import { Send } from "lucide-react";

interface IMessageInput {
  input: string;
  setInput: (value: string) => void;
  sendMessage: (event: React.FormEvent<HTMLFormElement>, name?: string) => void;
};

function MessageInput({ input, setInput, sendMessage }: IMessageInput) {
	return (
		<form onSubmit={sendMessage} className="flex w-full space-y-3 gap-2 pt-2">
			<input
				value={input}
				onChange={(e) => {setInput(e.target.value)}}
				placeholder="Type something..."
				className="input input-bordered flex-1"
			/>
			{/* <button type="submit" className="btn btn-primary">Send</button> */}
			<button
				type="submit"
				className={`btn ${input.trim() ? "btn-primary" : "btn-disabled"}`}
				disabled={!input.trim()}
			>
				<Send size={18}/>
			</button>
		</form>
	);
}

export function MessagesPage() {
	const { username } = useParams();
	const { authState } = useAuth();
	if (!authState || !authState.user) return;
  	const userId = authState.user.id;
	const [messages, setMessages] = useState<Message[]>([]);
 	const [input, setInput] = useState('');
	const msgRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		msgRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);

	useEffect(() => {
		if (!username) {
			return ;
		}

		async function getMessages() {
			try {
				const response = await fetch(`/api/messages/with/${encodeURIComponent(username)}`);
				if (!response.ok) {
					throw new Error("Error getting messages");
				}
				const data = await response.json();
				setMessages(data.messages);
			} catch (error) {
				console.error("Error getting messages: ", error);
				return ;
			}
		}
		getMessages();
	}, [username]);

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		
		if (!username || !input.trim()) {
			return ;
		}

		// const
		try {
			const response = await fetch(`/api/messages/with/${encodeURIComponent(username)}`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ content: input.trim() }),
			});
			if (!response.ok) {
				console.error('Error fetching /api/messages:', response.status);
				return;
			}

			const data = await response.json();

			setMessages((prev) => [...prev, data.message]);
			setInput('');
		} catch (error) {
			console.error('Error in message handleSubmit: ', error);
		}
	}

	return (
		<main className="w-[39rem] h-[43rem]  mx-auto flex flex-col">
			<h2 className="text-lg font-semibold border-b border-base-300 pb-1 mb-4">
				Messages with {username}
			</h2>
			<ul className="w-full h-full overflow-y-auto p-2">
				{ messages.map((msg) => {
					const isSender = userId === msg.senderId;
					return (
						<li key={msg.id} className={`chat ${isSender ? "chat-end" : "chat-start"}`}>
							<div ref={msgRef} className={`break-words chat-bubble ${isSender ? "chat-bubble-primary" : "chat-bubble-secondary"}`}>
								{msg.content}
							</div>
						</li>
					);
				})}
			</ul>
			<MessageInput input={input} setInput={setInput} sendMessage={handleSubmit} />
		</main>
	);
}

export default MessagesPage;