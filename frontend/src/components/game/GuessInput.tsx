import type { GuessEntity } from '../../types/game';
import { useState, useEffect, useId, useMemo, useRef } from 'react';

interface IGuessInput {
  input: string;
  setInput: (value: string) => void;
  submitFunc: (event: React.FormEvent<HTMLFormElement>, name?: string) => void;
  cards: GuessEntity[];
  guessed: string[];
}

const cleanInput = (str: string) => str.trim().toLowerCase().replace(/,\s*/g, ' ');

// cards not guessed yet whose name matches the query (prefix, or anywhere past 3 letters)
function matchCards(cards: GuessEntity[], guessed: string[], query: string) {
  const cleanQuery = cleanInput(query);
  return cards
    .filter((card) => !guessed.some((name) => cleanInput(name) === cleanInput(card.name)))
    .filter((card) =>
      cleanQuery.length > 3
        ? cleanInput(card.name).includes(cleanQuery)
        : cleanInput(card.name).startsWith(cleanQuery),
    );
}

function GuessInput({ input, setInput, submitFunc, cards, guessed }: IGuessInput) {
  const [delayInput, setDelayInput] = useState('');
  const [listIndex, setListIndex] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Typing anywhere on the page goes to the guess input. Focusing it during keydown,
  // before the browser inserts the character, makes that first key land in the input.
  useEffect(() => {
    function focusOnType(event: KeyboardEvent) {
      const isCharacter = event.key.length === 1;
      if (!isCharacter || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const active = document.activeElement;
      const isEditing =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable);
      // space on a focused button/link should still press it
      const isPressingControl = event.key === ' ' && active !== document.body;
      if (isEditing || isPressingControl) {
        return;
      }
      inputRef.current?.focus();
    }
    document.addEventListener('keydown', focusOnType);
    return () => document.removeEventListener('keydown', focusOnType);
  }, []);
  // the list floats over the board, so it must close when the input loses focus
  const [focused, setFocused] = useState(true);
  const listId = useId();

  // the visible list follows the debounced text
  const filtered = useMemo(
    () => matchCards(cards, guessed, delayInput),
    [cards, guessed, delayInput],
  );

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDelayInput(input);
      setListIndex(-1);
    }, 300);
    return () => clearTimeout(timeout);
  }, [input]);

  useEffect(() => {
    if (listIndex < 0) {
      return;
    }
    const listFocus = listRef.current?.children[listIndex];

    listFocus?.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [listIndex]);

  function handleKeyboardInput(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!delayInput.trim() || filtered.length === 0) {
        setListIndex(-1);
        return;
      }
      setListIndex((prev: number) => Math.min(prev + 1, filtered.length - 1));
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (listIndex < 0) {
        return;
      }
      setListIndex((prev: number) => Math.max(prev - 1, 0));
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const selected = listIndex >= 0 ? filtered[listIndex] : undefined;
      // Nothing highlighted but only one card matches: send that one. Matched against
      // the current text, not the debounced list, which can lag behind fast typing.
      const onlyMatch = input.trim() ? matchCards(cards, guessed, input) : [];
      const card = selected?.name ?? (onlyMatch.length === 1 ? onlyMatch[0].name : input);
      if (!card.trim()) {
        return;
      }
      setInput(card);
      // event.currentTarget.form?.requestSubmit();
      submitFunc(event as unknown as React.FormEvent<HTMLFormElement>, card);
      setListIndex(-1);
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      setListIndex(-1);
      setDelayInput('');
    }
  }

  function handleMouseInput(event: React.MouseEvent<Element, MouseEvent>, card: GuessEntity) {
    // | string) {
    event.preventDefault();
    // if (typeof card !== "string") {
    setInput(card.name);
    // }
    submitFunc(event as unknown as React.FormEvent<HTMLFormElement>, card.name);
    // setDelayInput(card.name);
    setListIndex(-1);
  }

  const open = focused && delayInput.trim().length > 0 && filtered.length > 0;
  const optionId = (index: number) => `${listId}-option-${index}`;

  return (
    // `relative` anchors the floating list right under the input
    <form onSubmit={submitFunc} className="relative w-full">
      {/* no focus outline/border change: the soft glow alone shows focus */}
      <label className="input input-lg w-full rounded-full border-base-300 bg-base-100 shadow-md transition-shadow focus-within:border-base-300 focus-within:shadow-[0_0_16px_0px] focus-within:shadow-accent/15 focus-within:outline-none">
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setListIndex(-1);
          }}
          placeholder="Type a card name..."
          aria-label="Card name"
          onKeyDown={handleKeyboardInput}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          ref={inputRef}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && listIndex >= 0 ? optionId(listIndex) : undefined}
          className="grow text-lg"
        />
      </label>
      {/* absolute + z-50: floats above the board instead of pushing it down */}
      {open && (
        <ul
          id={listId}
          role="listbox"
          ref={listRef}
          className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-base-300 bg-base-100 p-2 shadow-2xl"
        >
          {filtered.map((card, index) => (
            <li
              key={card.id}
              id={optionId(index)}
              role="option"
              aria-selected={listIndex === index}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${listIndex === index ? 'bg-base-200' : ''}`}
              onMouseEnter={() => setListIndex(index)}
              // mousedown + preventDefault: picks the card before the input blurs and closes the list
              onMouseDown={(e) => handleMouseInput(e, card)}
            >
              <img className="h-8 w-12 shrink-0 rounded-md object-cover" src={card.artUrl} alt="" />
              <span className="truncate">{card.name}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export default GuessInput;
