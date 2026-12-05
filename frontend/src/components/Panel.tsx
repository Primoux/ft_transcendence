import type { HTMLAttributes } from 'react';

type PanelProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section';
};

/**
 * The app's white surface (cards, boxes, game panels): one background, border, radius
 * and shadow everywhere. Layout, width and padding come from `className`.
 */
function Panel({ as: Tag = 'div', className = '', ...rest }: PanelProps) {
  return (
    <Tag className={`card border border-base-300 bg-base-100 shadow-xl ${className}`} {...rest} />
  );
}

export default Panel;
