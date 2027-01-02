import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import type {
  GuessEntity,
  CardEntity,
  GuessResult,
  SummaryEntity,
  AttributeStatus,
  GuessResponse,
  CardSearchCache,
} from '../types/game.ts';
import Spinner from '../components/Spinner.tsx';
import GuessInput from '../components/game/GuessInput.tsx';
import AttributeCell from '../components/game/AttributeCell.tsx';
import { getGuessEntities } from '../cardSearchCache.ts';
import { getSummaryEntity, setSummaryEntity, defaultSummary } from '../summaryCache.ts';
import Backdrop, { darkFade } from '../components/Backdrop.tsx';
import Panel from '../components/Panel.tsx';
import Card3D, { CARD_BACK_URL } from '../components/Card3D.tsx';
import DailyStats from '../components/game/DailyStats.tsx';
import { getGameMode } from '../gameModes.ts';
import { useAuth } from '../useAuth.ts';
import { toast } from 'sonner';
import type { Achievement } from '../types/achievement.ts';

const mode = getGameMode('classic');

const panelPadding = 'p-6 md:p-8';

const categories = [
  'Mana',
  'Color',
  'Types',
  'Sub-types',
  'Power',
  'Toughness',
  'Legendary',
  'Rarity',
  'Set',
];

// Hint cells of one row share a rounded box; the guess picture stays outside it.
function cellClass(index: number) {
  const ends =
    index === 0 ? 'rounded-l-xl pl-2' : index === categories.length - 1 ? 'rounded-r-xl pr-2' : '';
  return `bg-base-200 px-1 py-2 ${ends}`;
}

// same year: the set status says green or yellow; otherwise keep the year's arrow
const setTileStatus = (comp: Record<string, AttributeStatus>) =>
  comp['releaseYear'] === 'correct' ? comp['releaseSet'] : comp['releaseYear'];

function DlePage() {
  const auth = useAuth();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [gameInfo, setGameInfo] = useState<CardSearchCache>({
    version: 0,
    cards: [],
    session: '',
    history: [],
    totalWinners: 0,
    winnerRank: null,
  });
  const [summary, setSummary] = useState<SummaryEntity>({
    legStatus: false,
    comp: {
      manaValue: 'incorrect',
      colorIdentity: 'incorrect',
      types: 'incorrect',
      subtypes: 'incorrect',
      power: 'incorrect',
      toughness: 'incorrect',
      legStatus: 'incorrect',
      rarity: 'incorrect',
      releaseSet: 'incorrect',
      releaseYear: 'incorrect',
    },
    show: true,
  });
  const [init, setInit] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [guesses, setGuesses] = useState<GuessResult[]>([]);
  const [suggestions, setSuggestions] = useState<GuessEntity[]>([]);
  const [showWin, setShowWin] = useState(false);

  useEffect(() => {
    async function initialize() {
      try {
        const info = await getGuessEntities();
        setGameInfo(info);
        setGuesses(info.history);
        if (auth.authState.user?.id) {
          let currSummary = getSummaryEntity(auth.authState.user.id);
          if (info.history.length > 0 && isDefaultSummary(currSummary)) {
            currSummary = recreateSummary(info.history);
          }
          setSummary(currSummary);
        }
        setInit(true);
        setShowWin(info.history.some((guess: GuessResult) => guess.win));
        setSuggestions(info.cards);
      } catch (err) {
        console.error('init failed', err);
      } finally {
        setLoading(false);
      }
    }
    initialize();
  }, []);

  useEffect(() => {
    if (!init || !auth.authState.user?.id) {
      return;
    }
    setSummaryEntity(summary, auth.authState.user.id);
  }, [summary, init]);

  useEffect(() => {
    if (!guesses.some((guess: GuessResult) => guess.win)) {
      return;
    }
    const timeout = setTimeout(() => {
      setShowWin(true);
    }, 3900);
    return () => clearTimeout(timeout);
  }, [guesses]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>, name?: string) {
    event.preventDefault();

    const cleanInput = (str: string) => str.trim().toLowerCase().replace(/,\s*/g, ' ');
    const guess = cleanInput(name ?? input);
    const entity = gameInfo.cards.find((item: GuessEntity) => cleanInput(item.name) === guess);

    if (!entity) {
      console.error('Card not found');
      return;
    }

    try {
      const response = await fetch(`/api/dle/guess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session: gameInfo.session, card: entity.id }),
      });
      if (!response.ok) {
        console.error('Error fetching /api/dle/guess: ', response.status);
        return;
      }

      const result: GuessResponse = await response.json();

      if (!result.result) {
        return;
      }

      /** achievements */
      const res_achi_guess = await fetch(`/api/achievements/guess`, {
        method: 'POST',
      });
      if (!res_achi_guess.ok) {
        console.warn('Error fetchin /api/achievements/guess: ', res_achi_guess.status);
        // return; //? achievement not necessary for the game
      }
      if (res_achi_guess.status === 201) {
        const result: Achievement[] = await res_achi_guess.json();
        if (result.at(-1) !== undefined){
          toast.info(
            <div className="flex items-center gap-1">
                Achivement <span className="font-bold">{result.at(-1)!.title}</span> unlock!
            </div>,
          );
        }
      }

      if (result.result.win) {
        setGameInfo((info) => ({
          ...info,
          totalWinners: info.totalWinners + 1,
          winnerRank: result.winnerRank,
        }));

        const res_achi_win = await fetch(`/api/achievements/win`, {
          method: 'POST',
        });
        if (!res_achi_win.ok) {
          console.warn('Error fetchin /api/achievements/win: ', res_achi_win.status);
        }
        if (res_achi_win.status === 201) {
          const result: Achievement[] = await res_achi_win.json();
          if (result.at(-1) !== undefined){
            toast.info(
              <div className="flex items-center gap-1">
                  Achivement <span className="font-bold">{result.at(-1)!.title}</span> unlock!
              </div>,
            );
          }
        }

        if (guesses.length === 0) {
          const res_achi_first_try = await fetch(`/api/achievements/first-try`, {
            method: 'POST',
          });
          if (!res_achi_first_try.ok) {
            console.warn('Error fetchin /api/achievements/first-try: ', res_achi_first_try.status);
          }
          if (res_achi_first_try.status === 201) {
            const result: Achievement = await res_achi_first_try.json();
            toast.info(
              <div className="flex items-center gap-1">
                  Achivement <span className="font-bold">{result.title}</span> unlock!
              </div>,
            );
          }
        }
      }

      /** end achievements */

      setGuesses((prev: GuessResult[]) => [...prev, result.result]);
      setSummary((guess: SummaryEntity) => updateSummary(guess, result.result));
      setRefreshKey((guess: number) => guess + 1);
      setInput('');
    } catch (error) {
      console.error('Error in handleSubmit', error);
    }
  }

  function updateArray<T>(status: AttributeStatus, src: T[], dst?: T[]): T[] {
    if (dst === undefined) {
      dst = [];
    }
    if (src.length >= 1 && status === 'correct') {
      for (var item of src) {
        if (!dst.includes(item)) {
          dst.push(item);
        }
      }
    }
    if (src.length == 1 && !dst.includes(src[0])) {
      dst.push(src[0]);
    }
    return dst;
  }

  function isDefaultSummary(summary: SummaryEntity): boolean {
    if (JSON.stringify(summary) === JSON.stringify(defaultSummary)) {
      return true;
    }
    return false;
  }

  function updateNumber(comp: number, status: AttributeStatus, high?: number, low?: number) {
    if (status === 'correct') {
      high = comp;
      low = comp;
      return { high, low };
    }
    if (low === undefined && high === undefined) {
      if (status === 'higher') {
        low = comp;
      } else if (status === 'lower') {
        high = comp;
      }
    } else {
      if (status === 'higher' && (low === undefined || low < comp)) {
        low = comp;
      }
      if (status === 'lower' && (high === undefined || high > comp)) {
        high = comp;
      }
    }
    return { high, low };
  }

  function updateAttribute<key extends keyof CardEntity>(
    dst: SummaryEntity,
    src: CardEntity,
    key: key,
  ) {
    switch (key) {
      case 'manaValue':
        {
          const { high, low } = updateNumber(
            src.manaValue,
            dst.comp['manaValue'],
            dst.manaHigh,
            dst.manaLow,
          );
          dst.manaHigh = high;
          dst.manaLow = low;
        }
        break;
      case 'colorIdentity':
        dst.colorIdentity = updateArray(
          dst.comp['colorIdentity'],
          src.colorIdentity,
          dst.colorIdentity,
        );
        break;
      case 'types':
        dst.types = updateArray(dst.comp['types'], src.types, dst.types);
        break;
      case 'subtypes':
        dst.subtypes = updateArray(dst.comp['subtypes'], src.subtypes, dst.subtypes);
        break;
      case 'power':
        if (src.power) {
          const { high, low } = updateNumber(
            src.power,
            dst.comp['power'],
            dst.powerHigh,
            dst.powerLow,
          );
          dst.powerHigh = high;
          dst.powerLow = low;
        }
        break;
      case 'toughness':
        if (src.toughness) {
          const { high, low } = updateNumber(
            src.toughness,
            dst.comp['toughness'],
            dst.toughnessHigh,
            dst.toughnessLow,
          );
          dst.toughnessHigh = high;
          dst.toughnessLow = low;
        }
        break;
      case 'legStatus':
        dst.legStatus = src.legStatus;
        break;
      case 'rarity':
        dst.rarity = src.rarity;
        break;
      case 'releaseSet':
        dst.releaseSet = src.releaseSet;
        dst.releaseSetName = src.releaseSetName;
        break;
      case 'releaseYear':
        {
          const { high, low } = updateNumber(
            src.releaseYear,
            dst.comp['releaseYear'],
            dst.releaseYearHigh,
            dst.releaseYearLow,
          );
          dst.releaseYearHigh = high;
          dst.releaseYearLow = low;
        }
        break;
      default:
        dst.comp[key] = 'correct';
        break;
    }
  }

  function updateSummary(summary: SummaryEntity, guess: GuessResult): SummaryEntity {
    const updatedSummary: SummaryEntity = {
      ...summary,
      comp: { ...summary.comp },
    };

    // const keys = Object.keys(guess.card) as (keyof CardEntity)[];
    const keys = Object.keys(summary.comp) as (keyof CardEntity)[];
    for (const key of keys) {
      if (summary.comp[key] === 'correct') {
        continue;
      }
      if (
        guess.comp[key] === 'incorrect' &&
        summary.comp[key] !== undefined &&
        summary.comp[key] !== 'incorrect'
      ) {
        continue;
      }
      updatedSummary.comp[key] = guess.comp[key];
      if (key === 'legStatus' && updatedSummary.comp[key] !== 'correct') {
        updatedSummary.legStatus = !guess.card.legStatus;
        updatedSummary.comp[key] = 'correct';
        continue;
      }
      if (updatedSummary.comp[key] !== 'incorrect') {
        updateAttribute(updatedSummary, guess.card, key);
      }
    }
    return updatedSummary;
  }

  function recreateSummary(guesses: GuessResult[]): SummaryEntity {
    let summary = defaultSummary;
    for (const guess of guesses) {
      summary = updateSummary(summary, guess);
    }
    return summary;
  }

  const winningGuess = guesses.find((guess) => guess.win);
  const guessInput = (
    <GuessInput
      input={input}
      setInput={setInput}
      submitFunc={handleSubmit}
      cards={[...suggestions].sort((c1, c2) => c1.name.localeCompare(c2.name))}
      guessed={guesses.map((guess) => guess.card.name)}
    />
  );
  const summaryCells = [
    { value: summary.manaLow, value2: summary.manaHigh, comp: summary.comp['manaValue'] },
    { value: summary.colorIdentity, comp: summary.comp['colorIdentity'] },
    { value: summary.types, comp: summary.comp['types'] },
    { value: summary.subtypes, comp: summary.comp['subtypes'] },
    { value: summary.powerLow, value2: summary.powerHigh, comp: summary.comp['power'] },
    {
      value: summary.toughnessLow,
      value2: summary.toughnessHigh,
      comp: summary.comp['toughness'],
    },
    { value: summary.legStatus, comp: summary.comp['legStatus'] },
    { value: summary.rarity, comp: summary.comp['rarity'] },
    {
      value: summary.releaseYearLow,
      value2: summary.releaseYearHigh,
      value3: summary.releaseSet,
      setName: summary.releaseSetName,
      comp: setTileStatus(summary.comp),
    },
  ];

  // max-w-7xl (80rem): room for 9 fixed-width hint tiles plus the guess picture
  return (
    <main className="flex w-full max-w-7xl flex-col gap-6 py-6">
      <Backdrop sources={[mode.wallpaper]} overlayClassName={darkFade} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,40rem)_auto] lg:justify-center">
        {/* The card sets the row height. On wide screens the stats panel is taken out
            of the flow (absolute inset-0) so it can't make the row taller: it fills the
            card's height exactly and scrolls if its content ever doesn't fit. Its column
            is capped at 40rem and centred with the card, so it doesn't span the page. */}
        <div className="relative">
          <Panel className={`${panelPadding} lg:absolute lg:inset-0 lg:overflow-y-auto`}>
            {/* remounted on a win so the rankings are fetched again with the player in them */}
            {loading ? null : (
              <DailyStats
                key={showWin ? 'won' : 'playing'}
                title={mode.title}
                foundCount={gameInfo.totalWinners}
              />
            )}
          </Panel>
        </div>
        {/* back of the card until found, then it flips to the real card once the hint cells
            have finished revealing (same delay as the win message). The box keeps the card's
            size while loading; the card itself waits for the game, so a reloaded won game
            starts on the front unflipped. */}
        <div className="mx-auto aspect-[63/88] w-64 lg:w-80">
          {loading ? null : (
            <Card3D
              front={winningGuess?.fullCardUrl ?? CARD_BACK_URL}
              back={CARD_BACK_URL}
              frontAlt={winningGuess?.card.name}
              showBack={!showWin}
            />
          )}
        </div>
      </div>

      <Panel as="section" className={`${panelPadding} gap-4`} aria-label="Guesses">
        {loading ? (
          <div className="flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : showWin ? (
          <div className="flex flex-col items-center gap-1 text-center">
            <p className="font-beleren text-2xl">
              GG! You've won in {guesses.length} {guesses.length === 1 ? 'guess' : 'guesses'}!
            </p>
            {gameInfo.winnerRank !== null && (
              <p className="font-matrix opacity-70">
                {/* Matrix draws "#" small and raised: the rank uses Beleren, like the leaderboard */}
                Player <span className="font-beleren">#{gameInfo.winnerRank}</span> to find it
                today.
              </p>
            )}
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
            <p className="text-center font-matrix opacity-70">{mode.tagline}</p>
            {guessInput}
            <div className="flex items-baseline justify-end gap-1">
              <input
                id="summaryToggle"
                type="checkbox"
                checked={summary.show}
                className="toggle toggle-xs toggle-info"
                onChange={(e) => {
                  setSummary((prev) => ({ ...prev, show: e.target.checked }));
                }}
              />
              <label htmlFor="summaryToggle" className="text-sm text-info cursor-pointer">
                Show summary
              </label>
            </div>
          </div>
        )}

        {guesses.length > 0 && (
          // the 9 categories don't fit narrow screens: scroll sideways instead of squashing.
          // contain-paint: without it the flipping (3D) cells still widen the whole page
          <>
            <div className="hidden overflow-x-auto contain-paint md:block">
              <table className="mx-auto border-separate border-spacing-y-2">
                <thead>
                  <tr>
                    <th />
                    {categories.map((category) => (
                      <th
                        key={category}
                        className="px-1 font-beleren-sc text-sm font-normal opacity-70"
                      >
                        {category}
                      </th>
                    ))}
                  </tr>
                </thead>
                {/* key re-mounts the row after each guess so its reveal animation replays */}
                {!showWin && summary.show && (
                  <tbody key={refreshKey}>
                    <tr>
                      <td className="pr-3 font-beleren-sc text-sm">Summary</td>
                      {summaryCells.map((cell, i) => (
                        <td key={categories[i]} className={cellClass(i)}>
                          <AttributeCell {...cell} delay={400 * i} />
                        </td>
                      ))}
                    </tr>
                  </tbody>
                )}
                <tbody>
                  {guesses.toReversed().map((guess, index) => {
                    const isLastGuess = index === 0;
                    const card = {
                      manaValue: guess.card.manaValue,
                      colorIdentity: guess.card.colorIdentity,
                      types: guess.card.types,
                      subtypes: guess.card.subtypes,
                      power: guess.card.power,
                      toughness: guess.card.toughness,
                      legStatus: guess.card.legStatus,
                      rarity: guess.card.rarity,
                      releaseSet: guess.card.releaseSet,
                    };

                    return (
                      <tr key={guess.card.name}>
                        <td className="pr-3">
                          {/* tooltip on the right: the scrolling table wrapper would clip
                            one shown above the first row */}
                          <div className="tooltip tooltip-right" data-tip={guess.card.name}>
                            <img
                              className="h-14 max-w-19 rounded-lg object-cover"
                              src={guess.card.artUrl}
                              alt={guess.card.name}
                            />
                          </div>
                        </td>
                        {Object.entries(card).map(([name, value], i) => (
                          <td key={name} className={cellClass(i)}>
                            {name === 'releaseSet' ? (
                              <AttributeCell
                                value={guess.card.releaseYear}
                                value3={guess.card.releaseSet}
                                setName={guess.card.releaseSetName}
                                comp={setTileStatus(guess.comp)}
                                lastGuess={isLastGuess}
                                delay={400 * i}
                              />
                            ) : (
                              <AttributeCell
                                value={value}
                                comp={guess.comp[name]}
                                lastGuess={isLastGuess}
                                delay={400 * i}
                              />
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile layout */}
            <div className="flex flex-col divide-y divide-base-300 md:hidden">
              {!showWin && summary.show && (
                <div className="grid grid-cols-[4rem_1rem_repeat(3,4rem)] grid-rows-3 justify-center gap-x-0.5 gap-y-1 py-4">
                  <div className="col-start-1 row-start-1 row-span-3 flex items-center justify-center">
                    <span className="pr-3 font-beleren-sc text-sm">Summary</span>
                  </div>
                  {summaryCells.map((cell, i) => {
                    const positions = [
                      'col-start-3 row-start-1',
                      'col-start-4 row-start-1',
                      'col-start-5 row-start-1',
                      'col-start-3 row-start-2',
                      'col-start-4 row-start-2',
                      'col-start-5 row-start-2',
                      'col-start-3 row-start-3',
                      'col-start-4 row-start-3',
                      'col-start-5 row-start-3',
                    ];

                    return (
                      <div
                        key={categories[i]}
                        className={`${positions[i]} flex flex-col items-center`}
                      >
                        <span className="mb-0 text-center text-[10px] leading-none font-beleren-sc opacity-70">
                          {categories[i]}
                        </span>
                        <AttributeCell {...cell} delay={400 * i} />
                      </div>
                    );
                  })}
                </div>
              )}
              {guesses.toReversed().map((guess, index) => {
                const isLastGuess = index === 0;

                const card = {
                  manaValue: guess.card.manaValue,
                  colorIdentity: guess.card.colorIdentity,
                  types: guess.card.types,
                  subtypes: guess.card.subtypes,
                  power: guess.card.power,
                  toughness: guess.card.toughness,
                  legStatus: guess.card.legStatus,
                  rarity: guess.card.rarity,
                  releaseSet: guess.card.releaseSet,
                };

                return (
                  <div
                    key={guess.card.name}
                    className="grid grid-cols-[4rem_1rem_repeat(3,4rem)] grid-rows-3 justify-center gap-x-0.5 gap-y-1 py-4 first:pt-0 last:pb-0"
                  >
                    {/* Image: first column, spanning all 3 rows */}
                    <div className="col-start-1 row-start-1 row-span-3 flex items-center justify-center">
                      <div className="tooltip tooltip-right" data-tip={guess.card.name}>
                        <img
                          className="h-16 w-16 rounded-lg object-cover"
                          src={guess.card.artUrl}
                          alt={guess.card.name}
                        />
                      </div>
                    </div>

                    {Object.entries(card).map(([name, value], i) => {
                      const positions = [
                        'col-start-3 row-start-1',
                        'col-start-4 row-start-1',
                        'col-start-5 row-start-1',
                        'col-start-3 row-start-2',
                        'col-start-4 row-start-2',
                        'col-start-5 row-start-2',
                        'col-start-3 row-start-3',
                        'col-start-4 row-start-3',
                        'col-start-5 row-start-3',
                      ];

                      return (
                        <div key={name} className={`${positions[i]} flex flex-col items-center`}>
                          <span className="mb-0 text-center text-[10px] leading-none font-beleren-sc opacity-70">
                            {categories[i]}
                          </span>

                          {name === 'releaseSet' ? (
                            <AttributeCell
                              value={guess.card.releaseYear}
                              value3={guess.card.releaseSet}
                              setName={guess.card.releaseSetName}
                              comp={setTileStatus(guess.comp)}
                              lastGuess={isLastGuess}
                              delay={400 * i}
                            />
                          ) : (
                            <AttributeCell
                              value={value}
                              comp={guess.comp[name as keyof typeof guess.comp]}
                              lastGuess={isLastGuess}
                              delay={400 * i}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Panel>
    </main>
  );
}

export default DlePage;
