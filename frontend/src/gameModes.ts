import type { GameMode } from './components/GameModeCard';

// TODO: replace with flavor text from cards that match each game mode
const classicPlaceholderFlavor = {
  text: 'She remembers every word spoken, from the hero’s oath to the baby’s cry.',
  source: 'Eternal Witness',
};

const commanderPlaceholderFlavor = {
  text: 'Come, friends. Let us see if this world remembers us.',
  source: 'Abuelo, Ancestral Echo',
};

const hardcorePlaceholderFlavor = {
  text: 'It’s the largest library in the Multiverse. Of course it has the largest librarians.',
  source: 'Cogwork Archivist',
};

// DOM order puts Classic first (mobile stacking + keyboard/screen-reader order);
// the xl:order-* classes rearrange them to Commander | Classic | Hardcore on wide screens.
export const gameModes: (GameMode & { order: string })[] = [
  {
    id: 'classic',
    wallpaper: '/classic-illustration.webp',
    title: 'Classic',
    // same number as CLASSIC_PLAYABLE_CARDS_LIMIT in the backend
    tagline: "Guess today's card among the 500 most played creatures (EDHREC rank).",
    tint: 'from-warning/25 to-warning/5',
    flavor: classicPlaceholderFlavor,
    halo: 'hover:shadow-warning/40',
    link: '/dle',
    order: 'xl:order-2',
  },
  {
    id: 'commander',
    wallpaper: '/commander-illustration.webp',
    title: 'Commander',
    tagline: 'Find the legend leading the deck.',
    tint: 'from-secondary/20 to-success/10',
    flavor: commanderPlaceholderFlavor,
    halo: 'hover:shadow-secondary/40',
    order: 'xl:order-1',
  },
  {
    id: 'hardcore',
    wallpaper: '/hardcore-illustration.webp',
    title: 'Hardcore',
    tagline: "Try to find today's card among the 31,000+ possible mtg cards.",
    tint: 'from-accent/20 to-info/15',
    flavor: hardcorePlaceholderFlavor,
    halo: 'hover:shadow-accent/40',
    order: 'xl:order-3',
  },
];

export function getGameMode(id: string) {
  const mode = gameModes.find((mode) => mode.id === id);
  if (!mode) {
    throw new Error(`unknown game mode: ${id}`);
  }
  return mode;
}
