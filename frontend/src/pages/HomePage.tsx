import { useState } from 'react';
import GameModeCard, { type GameMode } from '../components/GameModeCard';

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
const modes: (GameMode & { order: string })[] = [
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
    tagline: 'Try to find today\'s card among the 31,000+ possible mtg cards.',
    tint: 'from-rose-100 to-orange-50',
    flavor: hardcorePlaceholderFlavor,
    halo: 'hover:shadow-rose-300/60',
    order: 'xl:order-3',
  },
];

// shown until the first hover/focus: the playable mode's wallpaper
const defaultWallpaper = modes.find((mode) => mode.id === 'classic')!.wallpaper;

// Page-wide backdrop for the landing page only. `fixed inset-0` pins it to the
// viewport (behind navbar and footer too) and -z-10 keeps it under all content.
// Every picture is stacked and only the active one is opaque, so switching is a
// plain opacity crossfade: no re-download (the cards already load the same URLs),
// no flash of empty background.
function Backdrop({ active }: { active: string }) {
  const sources = modes.map((mode) => mode.wallpaper);
  return (
    <div className="fixed inset-0 -z-10" aria-hidden="true">
      {sources.map((src) => (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          // blur + desaturate keep the mood without the detail
          className={`absolute inset-0 h-full w-full scale-105 object-cover blur-xs saturate-50 transition-opacity duration-300 motion-reduce:transition-none ${src === active ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      {/* white veil keeps text and cards readable over the art */}
      <div className="absolute inset-0 bg-base-100/30" />
    </div>
  );
}

function HomePage() {
  // last hovered/focused card's wallpaper; it's kept after leaving
  const [activeWallpaper, setActiveWallpaper] = useState(defaultWallpaper);

  return (
    <div className="w-full flex flex-col items-center gap-12 py-12">
      <Backdrop active={activeWallpaper} />
      <header className="text-center flex flex-col gap-2">
        <h1 className="font-beleren-sc text-5xl">MagicDle</h1>
        <p className="opacity-70">Chose a game mode : </p>
      </header>
      <ul className="flex w-full flex-col items-center gap-10 xl:flex-row xl:items-stretch xl:justify-evenly">
        {modes.map(({ order, ...mode }) => (
          <li
            key={mode.id}
            className={`w-full max-w-lg xl:w-[31%] xl:max-w-xl ${order}`}
            onMouseEnter={() => setActiveWallpaper(mode.wallpaper)}
            onFocus={() => setActiveWallpaper(mode.wallpaper)}
          >
            <GameModeCard {...mode} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default HomePage;
