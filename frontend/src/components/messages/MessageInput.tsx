import type { FormEvent } from 'react';
import { Send } from 'lucide-react';

interface IMessageInput {
  input: string;
  setInput: (value: string) => void;
  sendMessage: (event: FormEvent<HTMLFormElement>) => void;
}

export function MessageInput({ input, setInput, sendMessage }: IMessageInput) {
  return (
    <form onSubmit={sendMessage} className="flex w-full gap-2 pt-2">
      <input
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
        }}
        placeholder="Type something..."
        className="input input-bordered flex-1"
      />
      <button type="submit" className="btn btn-primary" disabled={!input.trim()}>
        <Send size={18} />
      </button>
    </form>
  );
}
