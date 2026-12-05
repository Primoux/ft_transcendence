import { Link } from 'react-router';
import { Lock, Play } from 'lucide-react';

export type GameMode = {
  id: string;
  title: string;
  tagline: string;
  // ambient background picture, served from /public
  wallpaper: string;
  // gradient in theme colours, e.g. 'from-info/20 to-accent/20' (full classes so Tailwind
  // picks them up); kept per mode so each card has its own mood
  tint: string;
  // hover glow colour, e.g. 'hover:shadow-accent/40' (full class so Tailwind picks it up)
  halo: string;
  // flavor line revealed on hover, Magic-card style (quote + attribution)
  flavor: { text: string; source: string };
  // only playable modes get a link; the others render as "coming soon"
  link?: string;
};

// Faded picture behind the content. `mix-blend-luminosity` keeps only the image's
// light and shadow and lets the pastel gradient underneath supply the colour, so
// every card stays in its own palette and dark art doesn't drown the text.
// It lives in its own clipped layer so the card itself needs no overflow-hidden
// (which would cut off the "Soon" sticker).
function Wallpaper({ src }: { src: string }) {
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden rounded-[inherit]" aria-hidden="true">
      <img
        src={src}
        alt=""
        decoding="async"
        // scale-110 hides the soft transparent edge the blur creates;
        // the card is a `group`, so hovering it (or focusing it) blurs the picture a bit more
        className="h-full w-full scale-110 object-cover opacity-30 blur-[2px] mix-blend-luminosity transition-[filter] duration-300 group-hover:blur-[5px] group-focus-visible:blur-[5px]"
      />
    </div>
  );
}

// a faint coloured glow instead of movement: the size comes from here, the colour from `halo`
const haloBase = 'transition-shadow duration-300 hover:shadow-[0_0_28px_4px]';

// `isolate` gives the card its own stacking context so the -z-10 wallpaper sits
// above the card's gradient but below its content; aspect-[3/2] makes it landscape.
// No explicit height: with height auto the ratio is only a minimum, so the card grows
// taller when the content needs it (narrow screens). Equal heights in the xl row come
// from the parent <li> being a flex container that stretches the card instead.
// bg-base-100 under the gradient: the theme tints are see-through, this keeps the card opaque
const cardBase = `group relative isolate flex aspect-[3/2] w-full flex-col gap-3 rounded-3xl border-2 bg-base-100 bg-gradient-to-br p-6 shadow-md ${haloBase}`;

function GameModeCard({ title, tagline, wallpaper, tint, halo, flavor, link }: GameMode) {
  const available = link !== undefined;

  const body = (
    <>
      <Wallpaper src={wallpaper} />
      {/* flex-1 centers the title in the space left above the flavor slot,
          which is what lifts it above the card's middle */}
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <h2 className="font-beleren-sc text-4xl">{title}</h2>
        <p className="max-w-xs text-base opacity-80">{tagline}</p>
      </div>
      {/* Always laid out (min-h reserves the room) and only faded in on hover, so the
          card doesn't change size. Hidden from screen readers while it's a placeholder. */}
      <figure
        aria-hidden="true"
        className="mx-auto min-h-16 max-w-sm text-center text-sm opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <blockquote className="italic line-clamp-2">{flavor.text}</blockquote>
        <figcaption className="mt-1 text-xs opacity-70">— {flavor.source}</figcaption>
      </figure>
    </>
  );

  if (available) {
    return (
      <Link
        to={link}
        className={`${cardBase} border-base-100 ${tint} ${halo} focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-accent motion-safe:animate-float`}
      >
        {body}
        <span className="btn btn-primary rounded-full self-center gap-2 px-8">
          <Play className="size-4 fill-current" />
          Play
        </span>
      </Link>
    );
  }

  return (
    <article
      aria-disabled="true"
      className={`${cardBase} border-dashed border-base-300 ${tint} ${halo} opacity-70 grayscale-[35%]`}
    >
      <span className="absolute -top-3 -right-3 rotate-12 rounded-full border-2 border-base-100 bg-warning px-3 py-1 font-beleren text-sm text-warning-content shadow-md">
        Soon™
      </span>
      {body}
      <span className="btn btn-disabled rounded-full self-center gap-2 px-6" aria-hidden="true">
        <Lock className="size-4" />
        Coming soon
      </span>
      <span className="sr-only">This mode is not available yet.</span>
    </article>
  );
}

export default GameModeCard;
