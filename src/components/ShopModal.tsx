import React from 'react';
import { Check, Coins, Play, Sparkles, X } from 'lucide-react';
import { CUP_STYLES, THEMES } from '../game/themes';
import { CupStyleId, PlayerSave, ThemeId } from '../game/types';

interface ShopModalProps {
  open: boolean;
  save: PlayerSave;
  onClose: () => void;
  onSelectTheme: (id: ThemeId) => void;
  onBuyTheme: (id: ThemeId, price: number) => void;
  onSelectCupStyle: (id: CupStyleId) => void;
  onBuyCupStyle: (id: CupStyleId, price: number) => void;
  onWatchAdForCoins: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  open,
  save,
  onClose,
  onSelectTheme,
  onBuyTheme,
  onSelectCupStyle,
  onBuyCupStyle,
  onWatchAdForCoins,
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="sheet-card" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div className="sheet-title-wrap">
            <Sparkles size={19} />
            <h2>Boba Café Shop</h2>
          </div>
          <div className="sheet-header-right">
            <span className="coin-pill coin-pill--sm">
              <Coins size={14} /> {save.coins}
            </span>
            <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="sheet-body">
          {/* Free Coins Rewarded Video Hook */}
          <div className="free-coins-row">
            <div>
              <strong>Free Boba Coins</strong>
              <p>Watch a short video to earn +60 coins</p>
            </div>
            <button type="button" className="reward-pill-btn" onClick={onWatchAdForCoins}>
              <Play size={13} fill="currentColor" /> +60
            </button>
          </div>

          {/* Themes */}
          <h3 className="section-label">Café Themes</h3>
          <div className="shop-grid">
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const t = THEMES[id];
              const owned = save.unlockedThemes.includes(id);
              const active = save.activeTheme === id;
              const canAfford = save.coins >= t.price;

              return (
                <button
                  key={id}
                  type="button"
                  className={`shop-item-card ${active ? 'shop-item-card--active' : ''}`}
                  onClick={() => {
                    if (owned) onSelectTheme(id);
                    else if (canAfford) onBuyTheme(id, t.price);
                  }}
                  disabled={!owned && !canAfford}
                >
                  <div className="theme-swatches">
                    {t.previewSwatches.map((color, idx) => (
                      <span key={idx} style={{ background: color }} />
                    ))}
                  </div>
                  <span className="shop-item-name">{t.name}</span>
                  <span className="shop-item-action">
                    {active ? (
                      <>
                        <Check size={12} /> Equipped
                      </>
                    ) : owned ? (
                      'Equip'
                    ) : (
                      <>
                        <Coins size={12} /> {t.price}
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Cup Styles */}
          <h3 className="section-label">Glassware Styles</h3>
          <div className="shop-list">
            {(Object.keys(CUP_STYLES) as CupStyleId[]).map((id) => {
              const style = CUP_STYLES[id];
              const owned = save.unlockedCupStyles.includes(id);
              const active = save.activeCupStyle === id;
              const canAfford = save.coins >= style.price;

              return (
                <div
                  key={id}
                  className={`shop-list-item ${active ? 'shop-list-item--active' : ''}`}
                >
                  <div>
                    <strong>{style.name}</strong>
                    <p>{style.description}</p>
                  </div>
                  <button
                    type="button"
                    className={active ? 'owned-badge' : 'secondary-pill-btn'}
                    disabled={!owned && !canAfford}
                    onClick={() => {
                      if (owned) onSelectCupStyle(id);
                      else if (canAfford) onBuyCupStyle(id, style.price);
                    }}
                  >
                    {active ? 'Active' : owned ? 'Use' : `${style.price} coins`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
