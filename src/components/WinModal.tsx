import React from 'react';
import { ArrowRight, Coins, Play, Sparkles } from 'lucide-react';

interface WinModalProps {
  open: boolean;
  level: number;
  baseCoins: number;
  movesCount: number;
  onClaimNormal: () => void;
  onClaimTripledWithAd: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  open,
  level,
  baseCoins,
  movesCount,
  onClaimNormal,
  onClaimTripledWithAd,
}) => {
  if (!open) return null;

  const tripled = baseCoins * 3;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="win-card">
        <div className="win-sparkle-ring">
          <Sparkles size={34} />
        </div>
        <p className="win-subtitle">Level {level} Complete!</p>
        <h2 className="win-title">Purr-fect Pour!</h2>
        <p className="win-meta">Cleared cleanly in {movesCount} pours</p>

        <div className="win-reward-box">
          <Coins size={22} />
          <span>+{baseCoins} Coins</span>
        </div>

        {/* High-converting optional Rewarded Video CTA */}
        <button
          type="button"
          className="win-cta-reward"
          onClick={onClaimTripledWithAd}
        >
          <span className="win-cta-badge">3X REWARD</span>
          <span className="win-cta-main">
            <Play size={16} fill="currentColor" />
            Watch Ad for +{tripled} Coins
          </span>
        </button>

        <button type="button" className="win-cta-next" onClick={onClaimNormal}>
          <span>Claim +{baseCoins} &amp; Next Level</span>
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
};
