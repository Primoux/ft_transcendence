import { useEffect, useState, useRef, useLayoutEffect, useCallback } from 'react';
import type { FormEvent } from 'react';
import type { Message } from '../../types/messages';
import { useAuth } from '../../useAuth';
import { socket } from '../../socket';
import type { User } from '../../types/user';
import { MessageInput } from '../../components/messages/MessageInput';
import Spinner from '../Spinner';
import { useSocket } from '../../SocketContext';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

export function Conversation({ username }: { username: string }) {
  const { authState } = useAuth();
  const { setActiveConversation } = useSocket();
  const userId = authState?.user?.id;
  const userMe = authState?.user?.username || "";
  const [friend, setFriend] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadOldMsg, setLoadOldMsg] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const msgRef = useRef<HTMLLIElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const msgHeightRef = useRef<number | null>(null);
  const topRef = useRef<HTMLLIElement>(null);
  const firstScroll = useRef(false);
  const oldRef = useRef(false);
  const navigate = useNavigate();

  const loadOldMessages = useCallback(async () => {
    if (!userId || loading || !nextCursor || oldRef.current) {
      return;
    }
    oldRef.current = true;
    const friendName = username;
    setLoadOldMsg(true);
    try {
      const response = await fetch(
        `/api/messages/with/${encodeURIComponent(friendName)}?cursor=${encodeURIComponent(nextCursor)}`,
        {
          credentials: 'include',
        },
      );
      if (!response.ok) {
        throw new Error('Error loading old messages');
      }
      const data = await response.json();
      msgHeightRef.current = listRef.current?.scrollHeight ?? null;
      setMessages((prev) => {
        const got = new Set(prev.map((msg) => msg.id));
        return [...data.messages.filter((msg: Message) => !got.has(msg.id)), ...prev];
      });
      setNextCursor(data.nextCursor);
    } catch (error) {
      console.error('Error loading old messages: ', error);
    } finally {
      oldRef.current = false;
      setLoadOldMsg(false);
    }
  }, [userId, loading, username, nextCursor]);

  useEffect(() => {
    setActiveConversation(username);
    return () => {
      setActiveConversation(null);
    };
  }, [username, setActiveConversation]);

  useEffect(() => {
    const root = listRef.current;
    const listTop = topRef.current;
    if (!userId || loading || !root || !listTop || !nextCursor) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadOldMessages();
        }
      },
      { root, rootMargin: '100px 0px 0px 0px', threshold: 0 },
    );
    observer.observe(listTop);
    return () => {
      observer.disconnect();
    };
  }, [userId, loading, nextCursor, loadOldMessages]);

  useLayoutEffect(() => {
    const listCurr = listRef.current;
    if (msgHeightRef.current !== null && listCurr) {
      listCurr.scrollTo({
        top: listCurr.scrollTop + listCurr.scrollHeight - msgHeightRef.current,
        behavior: 'instant',
      });
      msgHeightRef.current = null;
      return;
    }

    if (messages.length === 0) {
      return;
    }
    msgRef.current?.scrollIntoView({
      behavior: firstScroll.current ? 'smooth' : 'instant',
      block: 'nearest',
    });
    firstScroll.current = true;
  }, [messages]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    const friendName = username;
    const controller = new AbortController();
    async function handleMessages() {
      try {
        const response = await fetch(`/api/messages/with/${encodeURIComponent(friendName)}`, {
          credentials: 'include',
          signal: controller.signal,
        });
        if (response.status === 404) {
          toast.error("This user doesn't exist.");
          navigate(`'/users/${encodeURIComponent(userMe)}`, { replace: true });
          return ;
        }
        if ( response.status === 403) {
          toast.error(`You are no longer friends with ${friendName}.`);
          navigate(`'/users/${encodeURIComponent(userMe)}`, { replace: true });
          return ;
        }
        if (!response.ok) {
          throw new Error('Error getting messages');
        }

        const data = await response.json();
        setFriend(data.user);
        setMessages(data.messages);
        setNextCursor(data.nextCursor);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        console.error('Error getting messages: ', error);
        setError('Messages could not load.');
        return;
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }
    handleMessages();

    return () => {
      controller.abort();
    };
  }, [username, userId, navigate]);

  useEffect(() => {
    if (!friend) {
      return;
    }
    
    const friendName = username;
    const checkConversation = async() => {
      try {
        const response = await fetch(`/api/messages/with/${encodeURIComponent(friendName)}`, {
          credentials: 'include',
        });
        if (response.status === 404) {
          toast.error("This user doesn't exist.");
          navigate(`'/users/${encodeURIComponent(userMe)}`, { replace: true });
          return ;
        }
        if ( response.status === 403) {
          toast.error(`You are no longer friends with ${friendName}.`);
          navigate(`'/users/${encodeURIComponent(userMe)}`, { replace: true });
          return ;
        }
        if (!response.ok) {
          throw new Error('Error getting messages');
        }
      } catch (error) {
        console.error('Error getting messages: ', error);
      }
    };

    const interval = window.setInterval(checkConversation, 5000);
    return () => window.clearInterval(interval);
  }, [friend, userId, username, navigate, userMe]);

  useEffect(() => {
    if (!friend) {
      return;
    }
    const friendId = friend.id;

    function newMessage(message: Message & { senderUsername: string }) {
      if (message.senderId !== friendId) {
        return;
      }
      setMessages((prev) => {
        if (prev.some((msg) => msg.id === message.id)) {
          return prev;
        }
        return [...prev, message];
      });
    }
    socket.on('message:new', newMessage);

    return () => {
      socket.off('message:new', newMessage);
    };
  }, [friend]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId || !input.trim()) {
      return;
    }

    try {
      const response = await fetch(`/api/messages/with/${encodeURIComponent(username)}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: input.trim() }),
      });
      if (!response.ok) {
        console.error('Error fetching /api/messages:', response.status);
        return;
      }

      const data = await response.json();

      setMessages((prev) => {
        if (prev.some((msg) => msg.id === data.message.id)) {
          return prev;
        }
        return [...prev, data.message];
      });
      setInput('');
    } catch (error) {
      console.error('Error in message handleSubmit: ', error);
    }
  }

  if (!userId) {
    return null;
  }

  return (
    <main className="max-w-[50rem] w-[78dvw] h-[80dvh] mx-auto flex flex-col">
      <h2 className="text-lg font-semibold border-b border-base-300 pb-1 mb-4">
        Messages with {username}
      </h2>
      {error && <p className="text-error">{error}</p>}
      {loading && <p className="opacity-60">Loading messages...</p>}
      <ul
        ref={listRef}
        className="w-full flex-1 min-h-0 overflow-y-auto p-2 [overflow-anchor:none]"
      >
        <li ref={topRef} aria-hidden="true">
          {loadOldMsg && <Spinner size="sm" />}
        </li>
        {messages.map((msg) => {
          const isSender = userId === msg.senderId;
          return (
            <li key={msg.id} className={`chat ${isSender ? 'chat-end' : 'chat-start'}`}>
              <div
                className={`break-all chat-bubble ${isSender ? 'chat-bubble-primary' : 'chat-bubble-secondary'}`}
              >
                {msg.content}
              </div>
            </li>
          );
        })}
        <li ref={msgRef} aria-hidden="true" />
      </ul>
      <MessageInput input={input} setInput={setInput} sendMessage={handleSubmit} />
    </main>
  );
}
