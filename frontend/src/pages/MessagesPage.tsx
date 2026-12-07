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