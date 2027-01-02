export type GuessEntity = {
  id: string;
  name: string;
  artUrl: string;
};

export type ColorIdentity = 'White' | 'Black' | 'Blue' | 'Green' | 'Red' | 'Colorless';

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Mythic' | 'Special' | 'Bonus';

export type CardEntity = {
  id: string;
  name: string;
  artUrl: string;
  manaValue: number;
  colorIdentity: ColorIdentity[];
  types: string[];
  subtypes: string[];
  power?: number;
  toughness?: number;
  legStatus: boolean;
  rarity: Rarity;
  releaseSet: string;
  releaseSetName: string;
  releaseYear: number;
};

export type AttributeStatus = 'correct' | 'incorrect' | 'partially' | 'higher' | 'lower';

export type GuessResult = {
  win: boolean;
  fullCardUrl?: string;
  card: CardEntity;
  comp: Record<string, AttributeStatus>;
};

export type GuessResponse = {
  result: GuessResult;
  // the player's place among the day's winners, set on a win
  winnerRank: number | null;
};

export type SummaryEntity = {
  manaHigh?: number;
  manaLow?: number;
  colorIdentity?: ColorIdentity[];
  types?: string[];
  subtypes?: string[];
  powerHigh?: number;
  powerLow?: number;
  toughnessHigh?: number;
  toughnessLow?: number;
  legStatus: boolean;
  rarity?: Rarity;
  releaseSet?: string;
  releaseSetName?: string;
  releaseYearHigh?: number;
  releaseYearLow?: number;
  comp: Record<string, AttributeStatus>;
  show: boolean;
};

/** for caching */
export interface GameState {
  gameId: string; //? probably date
  guesses: string[];
  won: boolean;
  updatedAt: number; //? to delete
}

export interface LocalGameStorage {
  version: 1;
  games: Record<string, GameState>;
}

export type CardSearchCache = {
  version: number;
  cards: GuessEntity[];
  session: string;
  history: GuessResult[];
  totalWinners: number;
  winnerRank: number | null;
};
