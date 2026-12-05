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

  // `grid` (block) instead of daisyUI's inline-grid, so the tile isn't placed on a
  // text line and pushed off-centre
  return (
    <label className="swap swap-flip grid">
      <input type="checkbox" checked={flipped} readOnly />
      <div className="swap-on">{onMsg}</div>
      <div className="swap-off">{offMsg}</div>
    </label>
  );
}

export default SwapRes;
