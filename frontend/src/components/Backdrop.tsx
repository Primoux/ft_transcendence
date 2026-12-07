// Near-black over most of the screen; the wallpaper only shows along the borders so
// it doesn't pull attention away from the content. `closest-side` puts 100% at the middle
// of each screen edge (the default, farthest-corner, would put it at the corners and
// leave far more of the wallpaper visible).
export const darkFade = 'bg-[radial-gradient(closest-side,rgb(0_0_0/0.95)_70%,transparent)]';

type BackdropProps = {
  // every picture that may be shown; all are mounted so switching never re-downloads
  sources: string[];
  // the picture to show, defaults to the first one
  active?: string;
  // classes for the layer painted over the picture (white veil, dark vignette...)
  overlayClassName: string;
};

// Page-wide backdrop. `fixed inset-0` pins it to the viewport (behind navbar and
// footer too) and -z-10 keeps it under all content. Every picture is stacked and
// only the active one is opaque, so switching is a plain opacity crossfade with no
// flash of empty background.
function Backdrop({ sources, active = sources[0], overlayClassName }: BackdropProps) {
  return (
    // select-none + pointer-events-none: purely decorative, so it can't be selected
    // (double-clicking used to paint the whole screen with the blue selection highlight)
    // or catch clicks
    <div className="pointer-events-none fixed inset-0 -z-10 select-none" aria-hidden="true">
      {sources.map((src) => (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          // desaturated so the picture sets the mood without competing with the content
          className={`absolute inset-0 h-full w-full scale-105 object-cover saturate-80 transition-opacity duration-300 motion-reduce:transition-none ${src === active ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      <div className={`absolute inset-0 ${overlayClassName}`} />
    </div>
  );
}

export default Backdrop;
