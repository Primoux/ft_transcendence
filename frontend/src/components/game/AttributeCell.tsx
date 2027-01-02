import { Crown, X } from 'lucide-react';
import type { AttributeStatus } from '../../types/game.ts';
import DelayedDiv from './DelayedDiv.tsx';
import SwapRes from './SwapRes.tsx';

interface IAttributeCell {
  value?: string | number | string[] | boolean;
  value2?: number;
  value3?: string;
  setName?: string;
  comp?: AttributeStatus;
  lastGuess?: boolean;
  delay: number;
}

// Every tile (both faces, every row) has the same fixed size so columns line up and
// the flip never resizes anything. 7rem fits the longest single word ("Enchantment")
// and 5rem fits 4 lines of text, enough for long type/subtype lists.
const tileClass =
  'flex h-16 w-16 md:h-20 md:w-28 flex-col items-center justify-center overflow-hidden rounded-md p-1 md:p-2 text-center text-xs md:text-sm leading-4 break-words';

// numbers (mana value, power, toughness, ranges, years) stand out from text values
const numberClass = 'text-xl leading-6 font-semibold';

const isNumeric = (v: unknown) =>
  typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)));

function LegendaryIcon({ legendary }: { legendary: boolean }) {
  const label = legendary ? 'Legendary' : 'Not legendary';
  const Icon = legendary ? Crown : X;
  return (
    <span title={label}>
      <Icon className="size-6" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

// face shown before the cell flips to reveal the hint
const hiddenFace = (
  <div className={`${tileClass} bg-base-300`}>
    <img src="/planeswalker-icon.svg" alt="" className="h-7 opacity-40" />
  </div>
);

function AttributeCell({
  value,
  value2,
  value3,
  setName,
  comp,
  lastGuess = true,
  delay,
}: IAttributeCell) {
  if (
    comp !== 'correct' &&
    !isNaN(Number(value)) &&
    value2 !== undefined &&
    !isNaN(Number(value2)) &&
    value3 === undefined
  ) {
    value = Number(value) + 1;
    value2 = Number(value2) - 1;
    if (value === value2) {
      comp = 'correct';
    }
  }

  // theme colours (success / error / warning) as soft tints, with the theme's text colour
  const color =
    comp === 'correct' || (comp === undefined && value3 === undefined)
      ? 'bg-success/25 text-base-content'
      : comp === 'incorrect'
        ? 'bg-error/25 text-base-content'
        : 'bg-warning/30 text-base-content';

  const content =
    value3 === undefined ? (
      <div className={`${tileClass} ${color}`}>
        {Array.isArray(value) ? (
          value.length > 0 ? (
            value.every((v) => ['White', 'Blue', 'Black', 'Red', 'Green'].includes(v)) ? (
              <div className="flex flex-wrap items-center justify-center gap-0.5">
                {' '}
                {value.map((color) => (
                  <img
                    key={color}
                    className="w-5 h-5"
                    src={`/color/mtg-${color.toLowerCase()}.png`}
                    title={color}
                    alt={color}
                  />
                ))}
              </div>
            ) : (
              value.join(', ')
            )
          ) : (
            'N/A'
          )
        ) : value2 !== undefined && value !== undefined && value2 !== value ? (
          <span className={numberClass}>{`${value} - ${value2}`}</span>
        ) : typeof value === 'boolean' ? (
          <LegendaryIcon legendary={value} />
        ) : (
          <span className={isNumeric(value ?? value2) ? numberClass : ''}>
            {value?.toString() ?? value2?.toString() ?? 'N/A'}
            {comp === 'higher' ? '↑' : comp === 'lower' ? '↓' : ''}
          </span>
        )}
      </div>
    ) : (
      <div className={`${tileClass} ${color}`}>
        {/* set codes read as codes: LEA, not lea (CSS only, the data is unchanged) */}
        <span className="uppercase" title={setName}>
          {value3}
        </span>
        <span className={numberClass}>
          {value2 !== undefined && value !== undefined && value2 !== value ? (
            `${value} - ${value2}`
          ) : (
            <>
              {value ?? value2}
              {comp === 'higher' ? '↑' : comp === 'lower' ? '↓' : ''}
            </>
          )}
        </span>
      </div>
    );

  if (!lastGuess) {
    return content;
  }

  return (
    <DelayedDiv delay={delay}>
      <SwapRes delay={delay + 300} onMsg={content} offMsg={hiddenFace} />
    </DelayedDiv>
  );
}

export default AttributeCell;
