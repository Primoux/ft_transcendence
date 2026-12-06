import type { HTMLAttributes } from 'react';

type PanelProps = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'section';
  // red border, for irreversible actions (e.g. a "danger zone")
  danger?: boolean;
};

/**
 * The app's white surface (cards, boxes, game panels): one background, border, radius
 * and shadow everywhere. Layout, width and padding come from `className`.
 */
function Panel({ as: Tag = 'div', danger = false, className = '', ...rest }: PanelProps) {
  // the border colour is chosen here rather than overridden through className: two
  // border-colour classes would compete, and the winner depends on CSS order
  const border = danger ? 'border-error' : 'border-base-300';
  return <Tag className={`card border ${border} bg-base-100 shadow-xl ${className}`} {...rest} />;
}

export default Panel;
