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
      <div className="relative flex-1 min-w-0">
        <textarea
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Type something..."
          className={`textarea textarea-bordered w-full resize-none h-11 min-h-0 max-h-36 pr-16 ${input.length >= 2000 ? 'textarea-error' : ''}`}
          maxLength={2000}
          rows={1}
        />
        <span className="absolute bottom-1 right-4 text-xs opacity-30 pointer-events-none">
          {input.length}/2000
        </span>
      </div>
      <button type="submit" className="btn btn-primary" disabled={!input.trim()}>
        <Send size={18} />
      </button>
    </form>
  );
}
