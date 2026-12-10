import type { GuessEntity, GuessResult } from './types/game';
import Dexie from 'dexie';

type CardSearchCache = {
  version: number;
  cards: GuessEntity[];
  session: string;
  history: GuessResult[];
  totalWinners: number;
  winnerRank: number | null;
};

function checkDate(dateString: string): boolean {
  const cachedDate = new Date(dateString);
  const today = new Date();

  return (
    cachedDate.getFullYear() === today.getFullYear() &&
    cachedDate.getMonth() === today.getMonth() &&
    cachedDate.getDate() === today.getDate()
  );
}

const db = new Dexie('search_cards');
db.version(1).stores({ cards: 'id, name, artUrl', metadata: 'key' });

export async function getGuessEntities(): Promise<CardSearchCache> {
  const response = await fetch('/api/dle/classic/init');
  if (!response.ok) {
    throw new Error("Error: couldn't fetch cards for search bar");
  }

  const game_info = await response.json();

  let cards = await db.table('cards').toArray();
  const metadata = await db.table('metadata').get('date');
  if (!metadata || !checkDate(metadata.value) || cards.length === 0) {
    await db.transaction('rw', db.table('cards'), db.table('metadata'), async () => {
      await db.table('cards').clear();
      await db.table('cards').bulkPut(game_info.pool);
      await db.table('metadata').put({ key: 'date', value: new Date().toISOString() });
    });
    cards = game_info.pool;
  }

  const guesses: CardSearchCache = {
    version: 1,
    cards,
    session: game_info.session,
    history: game_info.guessResultList,
    totalWinners: game_info.totalWinners,
    winnerRank: game_info.winnerRank,
  };

  return guesses;
}
