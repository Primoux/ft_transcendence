import { useState } from 'react';
import Backdrop from '../components/Backdrop';
import GameModeCard from '../components/GameModeCard';
import { gameModes, getGameMode } from '../gameModes';

// shown until the first hover/focus: the playable mode's wallpaper
const defaultWallpaper = getGameMode('classic').wallpaper;
const wallpapers = gameModes.map((mode) => mode.wallpaper);

function HomePage() {
  // last hovered/focused card's wallpaper; it's kept after leaving
  const [activeWallpaper, setActiveWallpaper] = useState(defaultWallpaper);

  return (
    <div className="w-full flex flex-col items-center gap-12 py-12">
      <Backdrop
        sources={wallpapers}
        active={activeWallpaper}
        // white veil keeps text and cards readable over the art
        overlayClassName="bg-base-100/30"
      />
      <header className="text-center flex flex-col gap-2">
        <h1 className="font-beleren-sc text-5xl">MagicDle</h1>
        <p className="font-matrix opacity-70">Chose a game mode : </p>
      </header>
      <ul className="flex w-full flex-col items-center gap-10 xl:flex-row xl:items-stretch xl:justify-evenly">
        {gameModes.map(({ order, ...mode }) => (
          <li
            key={mode.id}
            className={`flex w-full max-w-lg xl:w-[31%] xl:max-w-xl ${order}`}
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
