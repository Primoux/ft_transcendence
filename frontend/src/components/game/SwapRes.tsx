import { useState, useEffect } from 'react';

function SwapRes({
  onMsg = 'Front',
  offMsg = 'Back',
  delay = 400,
}: {
  onMsg: React.ReactNode;
  offMsg: React.ReactNode;
  delay?: number;
}) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setFlipped(true);
    }, delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  // Not interactive: a plain div flipped with daisyUI's `swap-active` class instead of the
  // usual label + checkbox, and cursor-default to undo daisyUI's pointer cursor.
  // `grid` (block) instead of daisyUI's inline-grid, so the tile isn't placed on a
  // text line and pushed off-centre.
  return (
    <div className={`swap swap-flip grid cursor-default ${flipped ? 'swap-active' : ''}`}>
      <div className="swap-on">{onMsg}</div>
      <div className="swap-off">{offMsg}</div>
    </div>
  );
}

export default SwapRes;
