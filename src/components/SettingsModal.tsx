import React, { useState } from 'react';
import {
  BarChart3,
  Eye,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  X,
} from 'lucide-react';
import { AdStats, PlayerSave } from '../game/types';
import { ADMOB_CONFIG, adService } from '../services/adService';

interface SettingsModalProps {
  open: boolean;
  save: PlayerSave;
  adStats: AdStats;
  onClose: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleHaptics: () => void;
  onToggleColorblind: () => void;
  onJumpToLevel: (level: number) => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  save,
  adStats,
  onClose,
  onToggleSound,
  onToggleMusic,
  onToggleHaptics,
  onToggleColorblind,
  onJumpToLevel,
  onResetProgress,
}) => {
  const [jumpInput, setJumpInput] = useState(String(save.currentLevel));

  if (!open) return null;

  const cooldown = adService.getInterstitialCooldownRemainingSec();

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="sheet-card" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div className="sheet-title-wrap">
            <SlidersHorizontal size={18} />
            <h2>Settings &amp; Dev Telemetry</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="sheet-body">
          <div className="toggle-list">
            <label className="toggle-row">
              <span className="toggle-label">
                <Volume2 size={17} /> ASMR Sound Effects
              </span>
              <input
                type="checkbox"
                checked={save.soundEnabled}
                onChange={onToggleSound}
              />
            </label>

            <label className="toggle-row">
              <span className="toggle-label">
                <Music size={17} /> Chill Background Music
              </span>
              <input
                type="checkbox"
                checked={save.musicEnabled}
                onChange={onToggleMusic}
              />
            </label>

            <label className="toggle-row">
              <span className="toggle-label">
                <Smartphone size={17} /> iOS Taptic Haptics
              </span>
              <input
                type="checkbox"
                checked={save.hapticsEnabled}
                onChange={onToggleHaptics}
              />
            </label>

            <label className="toggle-row">
              <span className="toggle-label">
                <Eye size={17} /> Colorblind Symbols
              </span>
              <input
                type="checkbox"
                checked={save.colorblindMode}
                onChange={onToggleColorblind}
              />
            </label>
          </div>

          {/* Monetization Simulator Telemetry for Indie Dev Testing */}
          <div className="dev-panel">
            <div className="dev-panel-title">
              <BarChart3 size={15} />
              <span>Monetization Simulator (US Tier-1 eCPM)</span>
            </div>
            <div className="dev-stats-grid">
              <div>
                <span>Banner Impr.</span>
                <strong>{adStats.bannerImpressions}</strong>
              </div>
              <div>
                <span>Interstitials</span>
                <strong>{adStats.interstitialViews}</strong>
              </div>
              <div>
                <span>Rewarded Ads</span>
                <strong>{adStats.rewardedViews}</strong>
              </div>
              <div>
                <span>Est. Ad Rev</span>
                <strong>${adStats.estimatedRevenueUsd.toFixed(3)}</strong>
              </div>
            </div>
            <p className="dev-meta-line">
              Interstitial gate: Lv {ADMOB_CONFIG.minLevelForInterstitial}+ • Cooldown:{' '}
              {cooldown > 0 ? `${cooldown}s` : 'Ready'} • Remove Ads:{' '}
              {save.removeAds ? 'ON' : 'OFF'}
            </p>

            <div className="dev-jump-row">
              <input
                type="number"
                min={1}
                max={999}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                aria-label="Jump to level"
              />
              <button
                type="button"
                className="secondary-pill-btn"
                onClick={() => {
                  const n = Math.max(1, Math.min(999, parseInt(jumpInput, 10) || 1));
                  onJumpToLevel(n);
                  onClose();
                }}
              >
                Test Level
              </button>
            </div>

            <button
              type="button"
              className="danger-outline-btn"
              onClick={() => {
                onResetProgress();
                onClose();
              }}
            >
              <RotateCcw size={14} /> Reset Save &amp; Ad Stats
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
