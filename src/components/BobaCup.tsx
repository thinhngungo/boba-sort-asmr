import React from 'react';
import { FLAVORS } from '../game/flavors';
import { isCupComplete } from '../game/solver';
import { CupState, CupStyleId } from '../game/types';

interface BobaCupProps {
  cup: CupState;
  index: number;
  cupStyle: CupStyleId;
  colorblindMode: boolean;
  isSelected: boolean;
  isPouringSource: boolean;
  pourDirection: 'left' | 'right' | null;
  isReceiving: boolean;
  isInvalid: boolean;
  isHintFrom: boolean;
  isHintTo: boolean;
  isTutorialTarget?: 'from' | 'to' | null;
  compact: boolean;
  onSelect: (index: number) => void;
  cupRef: (el: HTMLButtonElement | null) => void;
}

function getCupPaths(style: CupStyleId): {
  outerPath: string;
  innerPath: string;
  rimY: number;
  bottomY: number;
} {
  if (style === 'mason-jar') {
    return {
      outerPath:
        'M 18 30 L 66 30 L 66 37 C 71 40 73 46 73 54 L 73 142 C 73 153 65 158 55 158 L 29 158 C 19 158 11 153 11 142 L 11 54 C 11 46 13 40 18 37 Z',
      innerPath:
        'M 21 34 L 63 34 L 63 39 C 68 42 69 47 69 54 L 69 141 C 69 149 63 154 54 154 L 30 154 C 21 154 15 149 15 141 L 15 54 C 15 47 16 42 21 39 Z',
      rimY: 34,
      bottomY: 154,
    };
  }
  if (style === 'potion-flask') {
    return {
      outerPath:
        'M 24 28 L 60 28 L 60 36 C 60 40 64 44 64 52 L 64 134 C 64 150 54 159 42 159 C 30 159 20 150 20 134 L 20 52 C 20 44 24 40 24 36 Z',
      innerPath:
        'M 27 32 L 57 32 L 57 38 C 57 42 60 46 60 52 L 60 134 C 60 147 52 155 42 155 C 32 155 24 147 24 134 L 24 52 C 24 46 27 42 27 38 Z',
      rimY: 32,
      bottomY: 155,
    };
  }
  return {
    outerPath:
      'M 10 34 L 74 34 L 65 147 C 64 154 58 158 51 158 L 33 158 C 26 158 20 154 19 147 Z',
    innerPath:
      'M 14 38 L 70 38 L 62 146 C 61 151 56 154 50 154 L 34 154 C 28 154 23 151 22 146 Z',
    rimY: 38,
    bottomY: 154,
  };
}

export const BobaCup: React.FC<BobaCupProps> = ({
  cup,
  index,
  cupStyle,
  colorblindMode,
  isSelected,
  isPouringSource,
  pourDirection,
  isReceiving,
  isInvalid,
  isHintFrom,
  isHintTo,
  isTutorialTarget,
  compact,
  onSelect,
  cupRef,
}) => {
  const complete = isCupComplete(cup);
  const paths = getCupPaths(cupStyle);
  const clipId = `cup-clip-${cup.id}-${index}`;

  const usableHeight = paths.bottomY - (paths.rimY + 12);
  const layerHeight = usableHeight / cup.capacity;
  const topFlavor =
    cup.layers.length > 0 && !cup.layers[cup.layers.length - 1].hidden
      ? FLAVORS[cup.layers[cup.layers.length - 1].flavor]
      : null;

  const classes = [
    'boba-cup-btn',
    compact ? 'boba-cup-btn--compact' : '',
    isSelected ? 'boba-cup-btn--selected' : '',
    complete ? 'boba-cup-btn--complete' : '',
    isInvalid ? 'boba-cup-btn--invalid' : '',
    isReceiving ? 'boba-cup-btn--receiving' : '',
    isPouringSource && pourDirection === 'right' ? 'boba-cup-btn--pour-right' : '',
    isPouringSource && pourDirection === 'left' ? 'boba-cup-btn--pour-left' : '',
    isHintFrom ? 'boba-cup-btn--hint-from' : '',
    isHintTo ? 'boba-cup-btn--hint-to' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={cupRef}
      type="button"
      className={classes}
      onClick={() => onSelect(index)}
      aria-label={`Cup ${index + 1}, ${cup.layers.length} of ${cup.capacity} filled${
        complete ? ', complete' : ''
      }`}
    >
      {(isHintFrom || isTutorialTarget === 'from') && (
        <span className="cup-hint-pill cup-hint-pill--from">Pour</span>
      )}
      {(isHintTo || isTutorialTarget === 'to') && (
        <span className="cup-hint-pill cup-hint-pill--to">Here</span>
      )}

      <svg
        viewBox="0 0 84 170"
        className="boba-cup-svg"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={paths.innerPath} />
          </clipPath>

          <linearGradient id={`glass-bg-${index}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.48)" />
            <stop offset="50%" stopColor="rgba(255,255,255,0.16)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.34)" />
          </linearGradient>

          {cup.layers.map((layer, li) => {
            if (layer.hidden) {
              return (
                <linearGradient
                  key={`grad-m-${li}`}
                  id={`liq-grad-${index}-${li}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#665A75" />
                  <stop offset="100%" stopColor="#3F354D" />
                </linearGradient>
              );
            }
            const f = FLAVORS[layer.flavor];
            return (
              <linearGradient
                key={`grad-${li}`}
                id={`liq-grad-${index}-${li}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={f.topColor} />
                <stop offset="100%" stopColor={f.bottomColor} />
              </linearGradient>
            );
          })}
        </defs>

        {/* Ground contact shadow */}
        <ellipse
          cx="42"
          cy="163"
          rx={cupStyle === 'potion-flask' ? 20 : 24}
          ry="4.5"
          fill="rgba(40, 20, 10, 0.14)"
        />

        {/* Completed Dome Lid + Boba Straw */}
        {complete && (
          <g className="cup-lid-group">
            <rect
              x="44"
              y="2"
              width="7"
              height="36"
              rx="3"
              transform="rotate(9 47 20)"
              fill={topFlavor?.bottomColor ?? '#D96B43'}
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.5"
            />
            {cupStyle === 'potion-flask' ? (
              <rect
                x="27"
                y="16"
                width="30"
                height="13"
                rx="4"
                fill="#C89B6E"
                stroke="#8B5E3C"
                strokeWidth="1.8"
              />
            ) : (
              <>
                <path
                  d="M 14 34 C 14 14 70 14 70 34 Z"
                  fill="rgba(255, 255, 255, 0.55)"
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="2"
                />
                <path
                  d="M 23 26 C 28 19 36 18 42 18"
                  fill="none"
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        )}

        {/* Back glass body */}
        <path d={paths.outerPath} fill={`url(#glass-bg-${index})`} />

        {/* Liquid layers */}
        <g clipPath={`url(#${clipId})`}>
          {cup.layers.map((layer, li) => {
            const yBottom = paths.bottomY - li * layerHeight;
            const yTop = yBottom - layerHeight - 0.8;
            const isTopLayer = li === cup.layers.length - 1;
            const flavor = FLAVORS[layer.flavor];

            return (
              <g
                key={`${li}-${layer.flavor}-${layer.hidden ? 'h' : 'v'}`}
                className="liquid-layer-group"
              >
                <rect
                  x="8"
                  y={yTop}
                  width="68"
                  height={layerHeight + 1.6}
                  fill={`url(#liq-grad-${index}-${li})`}
                />

                {isTopLayer && (
                  <ellipse
                    cx="42"
                    cy={yTop + 1.5}
                    rx="30"
                    ry="3.6"
                    fill={layer.hidden ? 'rgba(255,255,255,0.2)' : flavor.highlight}
                    opacity={isReceiving ? 0.95 : 0.65}
                  />
                )}

                {layer.hidden ? (
                  <text
                    x="42"
                    y={yTop + layerHeight * 0.66}
                    textAnchor="middle"
                    fontSize="16"
                    fontWeight="800"
                    fill="rgba(255,255,255,0.88)"
                  >
                    ?
                  </text>
                ) : (
                  <>
                    {flavor.topping === 'pearls' && (
                      <g opacity="0.72">
                        <circle cx="29" cy={yBottom - 6} r="3.4" fill={flavor.toppingColor} />
                        <circle cx="41" cy={yBottom - 8} r="3.6" fill={flavor.toppingColor} />
                        <circle cx="53" cy={yBottom - 6} r="3.2" fill={flavor.toppingColor} />
                        <circle cx="35" cy={yBottom - 14} r="2.6" fill={flavor.toppingColor} />
                        <circle cx="48" cy={yBottom - 15} r="2.8" fill={flavor.toppingColor} />
                      </g>
                    )}
                    {flavor.topping === 'bubbles' && (
                      <g opacity="0.75">
                        <circle cx="28" cy={yBottom - 10} r="2.4" fill={flavor.toppingColor} />
                        <circle cx="49" cy={yBottom - 14} r="3" fill={flavor.toppingColor} />
                        <circle cx="39" cy={yBottom - 7} r="1.8" fill={flavor.toppingColor} />
                      </g>
                    )}
                    {flavor.topping === 'specks' && (
                      <g opacity="0.65">
                        <circle cx="30" cy={yBottom - 9} r="1.6" fill={flavor.toppingColor} />
                        <circle cx="45" cy={yBottom - 14} r="1.8" fill={flavor.toppingColor} />
                        <circle cx="52" cy={yBottom - 7} r="1.5" fill={flavor.toppingColor} />
                        <circle cx="36" cy={yBottom - 17} r="1.4" fill={flavor.toppingColor} />
                      </g>
                    )}
                    {flavor.topping === 'stars' && (
                      <g opacity="0.75" fill={flavor.toppingColor}>
                        <circle cx="31" cy={yBottom - 11} r="2" />
                        <circle cx="50" cy={yBottom - 8} r="2.4" />
                        <circle cx="41" cy={yBottom - 17} r="1.5" />
                      </g>
                    )}

                    {colorblindMode && (
                      <text
                        x="42"
                        y={yTop + layerHeight * 0.65}
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="800"
                        fill="rgba(255,255,255,0.92)"
                        stroke="rgba(0,0,0,0.35)"
                        strokeWidth="0.6"
                      >
                        {flavor.symbol}
                      </text>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* Glass outline */}
        <path
          d={paths.outerPath}
          fill="none"
          stroke={complete ? 'rgba(255, 224, 130, 0.95)' : 'rgba(255, 255, 255, 0.85)'}
          strokeWidth={complete ? '2.8' : '2.3'}
          strokeLinejoin="round"
        />

        {/* Rim lip */}
        <rect
          x={cupStyle === 'potion-flask' ? 21 : cupStyle === 'mason-jar' ? 15 : 8}
          y={paths.rimY - 5}
          width={cupStyle === 'potion-flask' ? 42 : cupStyle === 'mason-jar' ? 54 : 68}
          height="6"
          rx="3"
          fill="rgba(255,255,255,0.75)"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth="1.2"
        />

        {/* Specular glass highlights */}
        <path
          d={
            cupStyle === 'potion-flask'
              ? 'M 26 52 L 26 128'
              : cupStyle === 'mason-jar'
                ? 'M 18 52 L 18 136'
                : 'M 19 46 L 26 140'
          }
          stroke="rgba(255,255,255,0.58)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d={
            cupStyle === 'potion-flask'
              ? 'M 57 62 L 57 110'
              : cupStyle === 'mason-jar'
                ? 'M 66 64 L 66 116'
                : 'M 63 54 L 59 112'
          }
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {cup.isExtra && cup.layers.length === 0 && (
          <text
            x="42"
            y="102"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="rgba(120, 90, 70, 0.55)"
          >
            +EXTRA
          </text>
        )}
      </svg>
    </button>
  );
};
