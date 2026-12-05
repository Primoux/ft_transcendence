import { useState } from 'react';

// the card back never changes, so it's served locally from /public
export const CARD_BACK_URL = '/mtg_card_back.webp';

type Card3DProps = {
  front: string;
  back: string;
  frontAlt?: string;
  // Leave it out for a card the player flips by clicking. Set it to let the parent
  // decide which face shows (e.g. reveal on win); clicking then does nothing.
  showBack?: boolean;
};

const faceClass = 'h-full w-full object-cover rounded-2xl';

function Card3D({ front, back, frontAlt = 'Front of the card', showBack }: Card3DProps) {
  const [flippedByClick, setFlippedByClick] = useState(false);
  const controlled = showBack !== undefined;
  const flipped = controlled ? showBack : flippedByClick;

  const faces = (
    <>
      <figure className="rounded-2xl">
        <div
          className={`swap swap-flip w-full aspect-[63/88] [perspective:100rem] ${flipped ? 'swap-active' : ''}`}
        >
          <img src={back} alt="Back of the card" className={`swap-on ${faceClass}`} />
          <img src={front} alt={frontAlt} className={`swap-off ${faceClass}`} />
        </div>
      </figure>
      {/* 8 empty divs needed for the 3D effect */}
      <div></div>
      <div></div>
      <div></div>
      <div></div>
      <div></div>
      <div></div>
      <div></div>
      <div></div>
    </>
  );

  if (controlled) {
    return <div className="hover-3d w-full">{faces}</div>;
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        aria-label={flipped ? 'Show the front of the card' : 'Show the back of the card'}
        className="hover-3d w-full cursor-pointer"
        onClick={() => setFlippedByClick(!flippedByClick)}
      >
        {faces}
      </button>
      <p className="font-matrix text-sm opacity-60 mb-2">Click the card to flip it</p>
    </div>
  );
}

export default Card3D;
