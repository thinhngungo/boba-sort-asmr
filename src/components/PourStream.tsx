import React from 'react';
import { FLAVORS } from '../game/flavors';
import { PourAnimationState } from '../game/types';

interface PourStreamProps {
  pour: PourAnimationState | null;
}

export const PourStream: React.FC<PourStreamProps> = ({ pour }) => {
  if (!pour) return null;

  const flavor = FLAVORS[pour.flavor];
  const startX =
    pour.direction === 'right'
      ? pour.fromRect.x + pour.fromRect.width * 0.78
      : pour.fromRect.x + pour.fromRect.width * 0.22;
  const startY = pour.fromRect.y + pour.fromRect.height * 0.22;

  const endX = pour.toRect.x + pour.toRect.width * 0.5;
  const endY = pour.toRect.y + pour.toRect.height * 0.62;

  // Smooth gravity-like quadratic curve from tilted rim into target cup
  const ctrlX = (startX + endX) * 0.5 + (pour.direction === 'right' ? 14 : -14);
  const ctrlY = Math.min(startY, endY) - 24;

  const d = `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;

  return (
    <svg className="pour-stream-overlay" aria-hidden="true">
      <defs>
        <linearGradient id="pour-stream-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={flavor.topColor} />
          <stop offset="100%" stopColor={flavor.bottomColor} />
        </linearGradient>
      </defs>

      {/* Soft outer glow */}
      <path
        d={d}
        fill="none"
        stroke={flavor.highlight}
        strokeWidth="12"
        strokeLinecap="round"
        opacity="0.45"
        className="pour-stream-path"
      />
      {/* Main liquid arc */}
      <path
        d={d}
        fill="none"
        stroke="url(#pour-stream-grad)"
        strokeWidth="7.5"
        strokeLinecap="round"
        className="pour-stream-path"
      />
      {/* Splash droplet circle at entry point */}
      <circle
        cx={endX}
        cy={endY - 6}
        r="7"
        fill={flavor.topColor}
        opacity="0.85"
        className="pour-splash-dot"
      />
    </svg>
  );
};
