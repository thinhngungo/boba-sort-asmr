import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  Coins,
  Lightbulb,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { asmrAudio } from './audio/asmrAudio';
import { AdOverlay } from './components/AdOverlay';
import { BobaCup } from './components/BobaCup';
import { ParticleBurst, ParticleLayer } from './components/ParticleLayer';
import { PourStream } from './components/PourStream';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { WinModal } from './components/WinModal';
import { FLAVORS } from './game/flavors';
import { generateLevel } from './game/levelGenerator';
import {
  canPour,
  getPourAmount,
  getSmartHint,
  hasAnyLegalMove,
  isBoardSolved,
  isCupComplete,
} from './game/solver';
import { THEMES } from './game/themes';
import {
  AdStats,
  CupState,
  CupStyleId,
  LevelConfig,
  MoveRecord,
  PlayerSave,
  PourAnimationState,
  ThemeId,
} from './game/types';
import { adService, SimulatedAdRequest } from './services/adService';
import { hapticsService } from './services/hapticsService';
import { loadSave, persistSave, resetAllProgress } from './services/storageService';

const MAX_EXTRA_CUPS_PER_LEVEL = 2;
const FREE_UNDOS_PER_LEVEL = 5;

function cloneCups(cups: CupState[]): CupState[] {
  return cups.map((c) => ({
    ...c,
    layers: c.layers.map((l) => ({ ...l })),
  }));
}

export const App: React.FC = () => {
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [levelConfig, setLevelConfig] = useState<LevelConfig>(() =>
    generateLevel(loadSave().currentLevel)
  );
  const [cups, setCups] = useState<CupState[]>(() => cloneCups(levelConfig.cups));
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [invalidIndex, setInvalidIndex] = useState<number | null>(null);
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [undosLeft, setUndosLeft] = useState<number>(FREE_UNDOS_PER_LEVEL);
  const [extraCupsUsed, setExtraCupsUsed] = useState<number>(0);
  const [pourAnim, setPourAnim] = useState<PourAnimationState | null>(null);
  const [receivingIndex, setReceivingIndex] = useState<number | null>(null);
  const [hintMove, setHintMove] = useState<{ fromIndex: number; toIndex: number } | null>(null);
  const [bursts, setBursts] = useState<ParticleBurst[]>([]);
  const [completedCountInLevel, setCompletedCountInLevel] = useState<number>(0);
  const [showWinModal, setShowWinModal] = useState<boolean>(false);
  const [showShop, setShowShop] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showAttPrompt, setShowAttPrompt] = useState<boolean>(false);
  const [adModal, setAdModal] = useState<SimulatedAdRequest | null>(null);
  const [adStats, setAdStats] = useState<AdStats>(() => adService.getStats());
  const [toast, setToast] = useState<string | null>(null);

  const playfieldRef = useRef<HTMLDivElement | null>(null);
  const cupRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isAnimatingRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const theme = THEMES[save.activeTheme];

  // Sync audio, music, haptics, and persistence
  useEffect(() => {
    asmrAudio.setEnabled(save.soundEnabled);
    asmrAudio.setMusicEnabled(save.musicEnabled);
    hapticsService.setEnabled(save.hapticsEnabled);
    persistSave(save);
  }, [save]);

  // Unlock background chill music on first touch & pause when app goes background
  useEffect(() => {
    const unlock = () => {
      asmrAudio.unlockAndStartMusic();
      window.removeEventListener('pointerdown', unlock);
    };
    const handleVisibility = () => {
      asmrAudio.setAppHidden(document.hidden);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Connect AdMob SDK / simulator modal & telemetry listener
  useEffect(() => {
    void adService.initialize(save.removeAds);
    adService.setModalListener(setAdModal);
    const unsub = adService.subscribeStats(setAdStats);
    return () => {
      adService.setModalListener(null);
      unsub();
    };
  }, []);

  // Remove native banner immediately when user purchases Remove Ads
  useEffect(() => {
    if (save.removeAds) {
      void adService.removeBanner();
    }
  }, [save.removeAds]);

  // Simulated 30s banner impression refresh in Web Preview
  useEffect(() => {
    if (save.removeAds || Capacitor.isNativePlatform()) return;
    adService.recordBannerImpression();
    const id = window.setInterval(() => {
      adService.recordBannerImpression();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [save.removeAds]);

  const showToastMsg = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const spawnBurstAtCup = useCallback((cupIdx: number, primary: string, secondary: string) => {
    const fieldEl = playfieldRef.current;
    const cupEl = cupRefs.current[cupIdx];
    if (!fieldEl || !cupEl) return;
    const fieldRect = fieldEl.getBoundingClientRect();
    const cupRect = cupEl.getBoundingClientRect();
    const burst: ParticleBurst = {
      id: Date.now() + Math.random(),
      x: cupRect.left - fieldRect.left + cupRect.width * 0.5,
      y: cupRect.top - fieldRect.top + cupRect.height * 0.25,
      color: primary,
      secondaryColor: secondary,
    };
    setBursts((prev) => [...prev, burst]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== burst.id));
    }, 950);
  }, []);

  const loadLevel = useCallback((levelNum: number) => {
    const cfg = generateLevel(levelNum);
    setLevelConfig(cfg);
    setCups(cloneCups(cfg.cups));
    setSelectedIndex(null);
    setInvalidIndex(null);
    setHistory([]);
    setUndosLeft(FREE_UNDOS_PER_LEVEL);
    setExtraCupsUsed(0);
    setPourAnim(null);
    setReceivingIndex(null);
    setHintMove(null);
    setCompletedCountInLevel(0);
    setShowWinModal(false);
    isAnimatingRef.current = false;
  }, []);

  const isSolved = useMemo(() => isBoardSolved(cups), [cups]);
  const isDeadlocked = useMemo(
    () => !isSolved && !pourAnim && !hasAnyLegalMove(cups),
    [cups, isSolved, pourAnim]
  );

  // Split cups into two balanced rows for ergonomic 1-hand portrait play
  const { topRow, bottomRow, compactMode } = useMemo(() => {
    const total = cups.length;
    const indexed = cups.map((cup, index) => ({ cup, index }));
    if (total <= 5) {
      return { topRow: indexed, bottomRow: [], compactMode: false };
    }
    const split = Math.ceil(total / 2);
    return {
      topRow: indexed.slice(0, split),
      bottomRow: indexed.slice(split),
      compactMode: total >= 9,
    };
  }, [cups]);

  const executePour = useCallback(
    (fromIdx: number, toIdx: number) => {
      const fromCup = cups[fromIdx];
      const toCup = cups[toIdx];
      const amount = getPourAmount(fromCup, toCup);
      if (amount <= 0) return;

      const flavor = fromCup.layers[fromCup.layers.length - 1].flavor;
      const targetBeforeFill = toCup.layers.length;

      isAnimatingRef.current = true;
      setSelectedIndex(null);
      setHintMove(null);

      // Compute screen geometry for liquid pour stream
      const fieldEl = playfieldRef.current;
      const fromEl = cupRefs.current[fromIdx];
      const toEl = cupRefs.current[toIdx];

      if (fieldEl && fromEl && toEl) {
        const fRect = fieldEl.getBoundingClientRect();
        const aRect = fromEl.getBoundingClientRect();
        const bRect = toEl.getBoundingClientRect();
        const fromRect = {
          x: aRect.left - fRect.left,
          y: aRect.top - fRect.top,
          width: aRect.width,
          height: aRect.height,
        };
        const toRect = {
          x: bRect.left - fRect.left,
          y: bRect.top - fRect.top,
          width: bRect.width,
          height: bRect.height,
        };
        const direction: 'left' | 'right' = toRect.x >= fromRect.x ? 'right' : 'left';
        setPourAnim({
          fromIndex: fromIdx,
          toIndex: toIdx,
          flavor,
          count: amount,
          fromRect,
          toRect,
          direction,
        });
      }

      setReceivingIndex(toIdx);
      asmrAudio.playPour(amount, targetBeforeFill);
      hapticsService.medium();

      // Apply liquid transfer mid-animation for tactile sync
      window.setTimeout(() => {
        const nextCups = cloneCups(cups);
        const src = nextCups[fromIdx];
        const dst = nextCups[toIdx];

        for (let i = 0; i < amount; i++) {
          const popped = src.layers.pop();
          if (popped) {
            dst.layers.push({ flavor: popped.flavor, hidden: false });
          }
        }

        // Uncover newly exposed top mystery "?" layer if any
        let revealed = false;
        if (src.layers.length > 0 && src.layers[src.layers.length - 1].hidden) {
          src.layers[src.layers.length - 1].hidden = false;
          revealed = true;
          asmrAudio.playMysteryReveal();
        }

        setCups(nextCups);
        setHistory((prev) => [
          ...prev,
          { fromIndex: fromIdx, toIndex: toIdx, count: amount, flavor, revealedFromIndex: revealed },
        ]);

        // Celebrate if target cup just completed
        if (isCupComplete(dst)) {
          const flavorDef = FLAVORS[flavor];
          setCompletedCountInLevel((prev) => {
            asmrAudio.playCupComplete(prev);
            return prev + 1;
          });
          hapticsService.success();
          spawnBurstAtCup(toIdx, flavorDef.topColor, flavorDef.highlight);
        }

        // Check level win
        if (isBoardSolved(nextCups)) {
          window.setTimeout(() => {
            asmrAudio.playLevelWin();
            hapticsService.success();
            setShowWinModal(true);
          }, 420);
        }
      }, 190);

      // Clear animation lock
      window.setTimeout(() => {
        setPourAnim(null);
        setReceivingIndex(null);
        isAnimatingRef.current = false;
      }, 390);
    },
    [cups, spawnBurstAtCup]
  );

  const handleSelectCup = useCallback(
    (index: number) => {
      if (isAnimatingRef.current || showWinModal) return;

      const tapped = cups[index];

      // Deselect same cup
      if (selectedIndex === index) {
        setSelectedIndex(null);
        asmrAudio.playDeselect();
        hapticsService.light();
        return;
      }

      // First selection: pick up source cup
      if (selectedIndex === null) {
        if (tapped.layers.length === 0 || isCupComplete(tapped)) {
          setInvalidIndex(index);
          asmrAudio.playInvalid();
          hapticsService.error();
          window.setTimeout(() => setInvalidIndex(null), 320);
          return;
        }
        setSelectedIndex(index);
        asmrAudio.playSelect();
        hapticsService.light();
        return;
      }

      // Second selection: attempt pour
      const source = cups[selectedIndex];
      if (canPour(source, tapped)) {
        executePour(selectedIndex, index);
        return;
      }

      // Invalid target -> shake & gently switch selection if tapped cup is selectable
      setInvalidIndex(index);
      asmrAudio.playInvalid();
      hapticsService.error();
      window.setTimeout(() => setInvalidIndex(null), 320);
      setSelectedIndex(null);
    },
    [cups, executePour, selectedIndex, showWinModal]
  );

  const handleUndo = async () => {
    if (isAnimatingRef.current || history.length === 0) return;

    if (undosLeft <= 0) {
      const earned = await adService.showRewarded('Refill +5 Undos');
      if (!earned) return;
      setUndosLeft(FREE_UNDOS_PER_LEVEL);
      showToastMsg('+5 Undos refilled!');
      return;
    }

    const last = history[history.length - 1];
    const nextCups = cloneCups(cups);
    const src = nextCups[last.fromIndex];
    const dst = nextCups[last.toIndex];

    if (last.revealedFromIndex && src.layers.length > 0) {
      src.layers[src.layers.length - 1].hidden = true;
    }

    for (let i = 0; i < last.count; i++) {
      const popped = dst.layers.pop();
      if (popped) {
        src.layers.push({ flavor: popped.flavor, hidden: false });
      }
    }

    setCups(nextCups);
    setHistory((prev) => prev.slice(0, -1));
    setUndosLeft((u) => Math.max(0, u - 1));
    setSelectedIndex(null);
    setHintMove(null);
    asmrAudio.playDeselect();
    hapticsService.light();
  };

  const handleRestart = () => {
    if (isAnimatingRef.current) return;
    loadLevel(levelConfig.level);
    asmrAudio.playDeselect();
    hapticsService.light();
  };

  const handleHint = async () => {
    if (isAnimatingRef.current || isSolved) return;

    if (save.hintTokens <= 0) {
      const earned = await adService.showRewarded('Unlock +2 Smart Hints');
      if (!earned) return;
      setSave((prev) => ({ ...prev, hintTokens: prev.hintTokens + 2 }));
      showToastMsg('+2 Smart Hints added!');
      return;
    }

    const move = getSmartHint(cups);
    if (!move) {
      showToastMsg('No winning move left — try Undo or +1 Cup!');
      asmrAudio.playInvalid();
      return;
    }

    setSave((prev) => ({ ...prev, hintTokens: Math.max(0, prev.hintTokens - 1) }));
    setHintMove(move);
    setSelectedIndex(move.fromIndex);
    asmrAudio.playSelect();
    hapticsService.light();
  };

  const handleAddExtraCup = async () => {
    if (isAnimatingRef.current || isSolved) return;
    if (extraCupsUsed >= MAX_EXTRA_CUPS_PER_LEVEL) {
      showToastMsg('Maximum extra cups added for this level.');
      return;
    }

    if (save.extraCupTokens > 0) {
      setSave((prev) => ({ ...prev, extraCupTokens: prev.extraCupTokens - 1 }));
    } else {
      const earned = await adService.showRewarded('Add +1 Extra Empty Cup');
      if (!earned) return;
    }

    setCups((prev) => [
      ...prev,
      {
        id: `cup-extra-${Date.now()}`,
        capacity: 4,
        layers: [],
        isExtra: true,
      },
    ]);
    setExtraCupsUsed((n) => n + 1);
    setHintMove(null);
    asmrAudio.playCupComplete(0);
    hapticsService.success();
    showToastMsg('+1 Extra Cup added!');
  };

  const advanceToNextLevel = async (coinsEarned: number) => {
    const completedLevel = levelConfig.level;
    const nextLevel = completedLevel + 1;

    setShowWinModal(false);
    asmrAudio.playCoin();

    const shouldAskAtt = !save.attAsked && completedLevel === 1;

    setSave((prev) => ({
      ...prev,
      currentLevel: nextLevel,
      coins: prev.coins + coinsEarned,
      totalLevelsCleared: prev.totalLevelsCleared + 1,
    }));

    // Respectful Interstitial gate: Lv 4+ & 90s cooldown & Remove Ads check
    await adService.maybeShowInterstitial(completedLevel, save.removeAds);

    loadLevel(nextLevel);

    if (shouldAskAtt) {
      setShowAttPrompt(true);
    }
  };

  const handleClaimTripledWin = async () => {
    const earned = await adService.showRewarded('3x Level Clear Coins');
    if (earned) {
      await advanceToNextLevel(levelConfig.rewardCoins * 3);
    }
  };

  const handleWatchAdForShopCoins = async () => {
    const earned = await adService.showRewarded('Shop +60 Free Coins');
    if (earned) {
      asmrAudio.playCoin();
      setSave((prev) => ({ ...prev, coins: prev.coins + 60 }));
      showToastMsg('+60 Boba Coins earned!');
    }
  };

  // Level 1 gentle first-move tutorial target
  const tutorialFrom = levelConfig.level === 1 && history.length === 0 && selectedIndex === null ? 0 : null;
  const tutorialTo = levelConfig.level === 1 && history.length === 0 && selectedIndex === 0 ? 3 : null;

  const renderCup = ({ cup, index }: { cup: CupState; index: number }) => (
    <BobaCup
      key={cup.id}
      cup={cup}
      index={index}
      cupStyle={save.activeCupStyle}
      colorblindMode={save.colorblindMode}
      isSelected={selectedIndex === index}
      isPouringSource={pourAnim?.fromIndex === index}
      pourDirection={pourAnim?.fromIndex === index ? pourAnim.direction : null}
      isReceiving={receivingIndex === index}
      isInvalid={invalidIndex === index}
      isHintFrom={hintMove?.fromIndex === index}
      isHintTo={hintMove?.toIndex === index}
      isTutorialTarget={
        tutorialFrom === index ? 'from' : tutorialTo === index ? 'to' : null
      }
      compact={compactMode}
      onSelect={handleSelectCup}
      cupRef={(el) => {
        cupRefs.current[index] = el;
      }}
    />
  );

  return (
    <div
      className="app-viewport"
      style={
        {
          '--bg-gradient': theme.bgGradient,
          '--surface-bg': theme.surfaceBg,
          '--surface-border': theme.surfaceBorder,
          '--text-primary': theme.textPrimary,
          '--text-muted': theme.textMuted,
          '--accent': theme.accent,
          '--accent-text': theme.accentText,
        } as React.CSSProperties
      }
    >
      <div className="phone-shell">
        {/* Top HUD */}
        <header className="top-hud">
          <button
            type="button"
            className="hud-icon-btn"
            onClick={() => setShowSettings(true)}
            aria-label="Settings"
          >
            <Settings size={20} />
          </button>

          <div className="level-center">
            <div className="level-title-row">
              <h1>Level {levelConfig.level}</h1>
              {levelConfig.badge === 'mystery' && (
                <span className="level-tag level-tag--mystery">? MYSTERY</span>
              )}
              {levelConfig.badge === 'hard' && (
                <span className="level-tag level-tag--hard">HARD</span>
              )}
            </div>
            <p className="level-sub">
              {levelConfig.level === 1 && history.length === 0
                ? 'Tap a cup to pour matching boba flavors'
                : `${completedCountInLevel} / ${levelConfig.colorCount} cups sealed`}
            </p>
          </div>

          <div className="hud-right-group">
            <button
              type="button"
              className="coin-pill"
              onClick={() => setShowShop(true)}
              aria-label="Open Shop"
            >
              <Coins size={15} />
              <span>{save.coins}</span>
            </button>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={() => setShowShop(true)}
              aria-label="Themes and Shop"
            >
              <Palette size={19} />
            </button>
          </div>
        </header>

        {/* Main Playfield */}
        <main className="playfield" ref={playfieldRef}>
          <div className="cup-rows">
            <div className="cup-row">{topRow.map(renderCup)}</div>
            {bottomRow.length > 0 && (
              <div className="cup-row">{bottomRow.map(renderCup)}</div>
            )}
          </div>

          <PourStream pour={pourAnim} />
          <ParticleLayer bursts={bursts} />

          {/* Gentle Deadlock Helper Banner */}
          {isDeadlocked && (
            <div className="deadlock-banner">
              <span>No moves left! Undo or add an extra cup.</span>
              <button type="button" onClick={handleAddExtraCup}>
                <Plus size={14} /> Add Cup
              </button>
            </div>
          )}

          {/* Subtle Toast */}
          {toast && <div className="floating-toast">{toast}</div>}
        </main>

        {/* Bottom Booster Bar (generous spacing above Banner Ad for AdMob compliance) */}
        <section className="booster-dock" aria-label="Game Boosters">
          <button
            type="button"
            className="booster-btn"
            onClick={handleUndo}
            disabled={history.length === 0}
          >
            <span className="booster-badge">
              {undosLeft > 0 ? (
                undosLeft
              ) : (
                <>
                  <Play size={9} fill="currentColor" /> AD
                </>
              )}
            </span>
            <Undo2 size={21} />
            <span className="booster-label">Undo</span>
          </button>

          <button type="button" className="booster-btn" onClick={handleRestart}>
            <RotateCcw size={21} />
            <span className="booster-label">Restart</span>
          </button>

          <button type="button" className="booster-btn" onClick={handleHint}>
            <span className="booster-badge">
              {save.hintTokens > 0 ? (
                save.hintTokens
              ) : (
                <>
                  <Play size={9} fill="currentColor" /> AD
                </>
              )}
            </span>
            <Lightbulb size={21} />
            <span className="booster-label">Hint</span>
          </button>

          <button
            type="button"
            className="booster-btn booster-btn--highlight"
            onClick={handleAddExtraCup}
            disabled={extraCupsUsed >= MAX_EXTRA_CUPS_PER_LEVEL}
          >
            <span className="booster-badge booster-badge--accent">
              {save.extraCupTokens > 0 ? (
                save.extraCupTokens
              ) : (
                <>
                  <Play size={9} fill="currentColor" /> AD
                </>
              )}
            </span>
            <Plus size={22} />
            <span className="booster-label">+1 Cup</span>
          </button>
        </section>

        {/* Bottom Adaptive Banner Ad Slot (Web Preview simulator; native iOS uses AdMob SDK) */}
        {!save.removeAds && !Capacitor.isNativePlatform() && (
          <footer className="banner-ad-slot" aria-label="Advertisement Banner">
            <div className="banner-ad-content">
              <span className="banner-ad-tag">AD</span>
              <span className="banner-ad-text">
                AdMob iOS Adaptive Banner (320×50)
              </span>
            </div>
          </footer>
        )}
        {!save.removeAds && Capacitor.isNativePlatform() && (
          <div style={{ height: 56 }} aria-hidden="true" />
        )}

        {/* Modals */}
        <WinModal
          open={showWinModal}
          level={levelConfig.level}
          baseCoins={levelConfig.rewardCoins}
          movesCount={history.length}
          onClaimNormal={() => advanceToNextLevel(levelConfig.rewardCoins)}
          onClaimTripledWithAd={handleClaimTripledWin}
        />

        <ShopModal
          open={showShop}
          save={save}
          onClose={() => setShowShop(false)}
          onSelectTheme={(id: ThemeId) => setSave((prev) => ({ ...prev, activeTheme: id }))}
          onBuyTheme={(id: ThemeId, price: number) => {
            asmrAudio.playCoin();
            setSave((prev) => ({
              ...prev,
              coins: prev.coins - price,
              unlockedThemes: [...prev.unlockedThemes, id],
              activeTheme: id,
            }));
          }}
          onSelectCupStyle={(id: CupStyleId) =>
            setSave((prev) => ({ ...prev, activeCupStyle: id }))
          }
          onBuyCupStyle={(id: CupStyleId, price: number) => {
            asmrAudio.playCoin();
            setSave((prev) => ({
              ...prev,
              coins: prev.coins - price,
              unlockedCupStyles: [...prev.unlockedCupStyles, id],
              activeCupStyle: id,
            }));
          }}
          onWatchAdForCoins={handleWatchAdForShopCoins}
        />

        <SettingsModal
          open={showSettings}
          save={save}
          adStats={adStats}
          onClose={() => setShowSettings(false)}
          onToggleSound={() =>
            setSave((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onToggleMusic={() =>
            setSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }))
          }
          onToggleHaptics={() =>
            setSave((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }))
          }
          onToggleColorblind={() =>
            setSave((prev) => ({ ...prev, colorblindMode: !prev.colorblindMode }))
          }
          onJumpToLevel={(lvl) => {
            setSave((prev) => ({ ...prev, currentLevel: lvl }));
            loadLevel(lvl);
          }}
          onResetProgress={() => {
            const fresh = resetAllProgress();
            adService.resetStats();
            setSave(fresh);
            loadLevel(1);
            showToastMsg('Progress & ad telemetry reset.');
          }}
        />

        {/* iOS ATT Pre-Prompt Preview (Best Practice: shown after player enjoys Level 1) */}
        {showAttPrompt && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="att-card">
              <div className="att-icon">
                <Sparkles size={26} />
              </div>
              <h3>Support Free Boba Levels</h3>
              <p>
                Allowing relevant ads keeps <strong>Boba Sort ASMR</strong> 100% free and
                never increases the number of ads you see.
              </p>
              <span className="att-dev-note">
                (iOS ATT Pre-Prompt Preview — triggers Apple&apos;s system tracking dialog on real
                iPhone)
              </span>
              <button
                type="button"
                className="win-cta-next"
                onClick={() => {
                  setSave((prev) => ({ ...prev, attAsked: true }));
                  setShowAttPrompt(false);
                  void adService.requestTrackingAuthorization();
                }}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* Simulated Rewarded / Interstitial Ad Overlay */}
        <AdOverlay request={adModal} />
      </div>
    </div>
  );
};

export default App;
