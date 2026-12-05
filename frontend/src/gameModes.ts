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
    wallpaper: '/classic-wallpaper.webp',
    title: 'Classic',
    tagline: "Guess today's mystery card from the most played ones.",
    tint: 'from-sky-100 to-violet-100',
    flavor: classicPlaceholderFlavor,
    halo: 'hover:shadow-violet-300/60',
    link: '/dle',
    order: 'xl:order-2',
  },
  {
    id: 'commander',
    wallpaper: '/commander-wallpaper.jpg',
    title: 'Commander',
    tagline: 'Find the legend leading the deck.',
    tint: 'from-emerald-100 to-lime-50',
    flavor: commanderPlaceholderFlavor,
    halo: 'hover:shadow-emerald-300/60',
    order: 'xl:order-1',
  },
  {
    id: 'hardcore',
    wallpaper: '/hardcore-wallpaper.jpg',
    title: 'Hardcore',
    tagline: "Try to find today's card among the 31,000+ possible mtg cards.",
    tint: 'from-rose-100 to-orange-50',
    flavor: hardcorePlaceholderFlavor,
    halo: 'hover:shadow-rose-300/60',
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
