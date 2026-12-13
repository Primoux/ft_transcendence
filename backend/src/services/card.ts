import { GameMode, type MagicCard } from '../../generated/client.js';
import { cardRepository } from '../data/repositories/index.js';

const CLASSIC_PLAYABLE_CARDS_LIMIT = 500;
const DEFAULT_PLAYABLE_CARDS_LIMIT = 1000;

const CardType = {
  CREATURE: 'Creature',
} as const;

type CardType = (typeof CardType)[keyof typeof CardType];

export const cardService = {
  async getPlayableCardsForMode(mode: GameMode): Promise<MagicCard[]> {
    switch (mode) {
      case GameMode.CLASSIC:
        return cardRepository.findAllPlayable(CLASSIC_PLAYABLE_CARDS_LIMIT, CardType.CREATURE);
      default:
        return cardRepository.findAllPlayable(DEFAULT_PLAYABLE_CARDS_LIMIT);
    }
  },
};
