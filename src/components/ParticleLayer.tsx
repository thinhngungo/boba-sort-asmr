import React from 'react';

export interface ParticleBurst {
  id: number;
  x: number;
  y: number;
  color: string;
  secondaryColor: string;
}

interface ParticleLayerProps {
  bursts: ParticleBurst[];
}

const OFFSETS = [
  { dx: -44, dy: -66, s: 1.0, d: 0 },
  { dx: -22, dy: -82, s: 0.8, d: 40 },
  { dx: 0, dy: -92, s: 1.15, d: 20 },
  { dx: 24, dy: -78, s: 0.85, d: 60 },
  { dx: 46, dy: -62, s: 1.0, d: 30 },
  { dx: -34, dy: -38, s: 0.7, d: 80 },
  { dx: 36, dy: -42, s: 0.75, d: 70 },
  { dx: 12, dy: -56, s: 0.9, d: 50 },
];

export const ParticleLayer: React.FC<ParticleLayerProps> = ({ bursts }) => {
  if (bursts.length === 0) return null;

  return (
    <div className="particle-layer" aria-hidden="true">
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className="particle-origin"
          style={{ left: `${burst.x}px`, top: `${burst.y}px` }}
        >
          {OFFSETS.map((o, i) => (
            <span
              key={i}
              className={`particle-dot ${i % 2 === 0 ? 'particle-dot--star' : ''}`}
              style={
                {
                  '--dx': `${o.dx}px`,
                  '--dy': `${o.dy}px`,
                  '--scale': o.s,
                  '--delay': `${o.d}ms`,
                  background: i % 2 === 0 ? burst.color : burst.secondaryColor,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
};
