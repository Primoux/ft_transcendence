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
        className="textarea textarea-bordered flex-1 resize-none min-h-11 max-h-36"
        maxLength={2000}
        rows={1}
      />
      <button type="submit" className="btn btn-primary" disabled={!input.trim()}>
        <Send size={18} />
      </button>
    </form>
  );
}
