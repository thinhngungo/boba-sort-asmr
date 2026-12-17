import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { AdStats } from '../game/types';
import { loadAdStats, persistAdStats } from './storageService';

/**
 * Production AdMob Service + Web Simulator.
 *
 * - On iOS native (`Capacitor.isNativePlatform()`), calls `@capacitor-community/admob`.
 * - On Web/Windows preview, runs a realistic eCPM simulator so you can test
 *   all ad placements, cooldowns, and Remove Ads flows without Xcode.
 */

export const ADMOB_CONFIG = {
  // Production Google AdMob iOS IDs for Boba Sort ASMR
  iosBannerId: 'ca-app-pub-7148425141846708/5950791989',
  iosInterstitialId: 'ca-app-pub-7148425141846708/8872614585',
  iosRewardedId: 'ca-app-pub-7148425141846708/8158298714',
  isTesting: false,
  // Monetization guardrails (protect D1 retention & App Store reviews)
  minLevelForInterstitial: 4,
  interstitialCooldownMs: 90_000, // Minimum 90s between interstitial ads
};

// Typical US Tier-1 iOS eCPM assumptions (USD per 1,000 impressions) for dev simulator estimate
const SIM_ECPM = {
  banner: 1.8,
  interstitial: 16.0,
  rewarded: 32.0,
};

export interface SimulatedAdRequest {
  type: 'interstitial' | 'rewarded';
  placement: string;
  durationSec: number;
  resolve: (rewarded: boolean) => void;
}

type AdModalListener = (req: SimulatedAdRequest | null) => void;
type StatsListener = (stats: AdStats) => void;

class AdService {
  private lastInterstitialAt = 0;
  private modalListener: AdModalListener | null = null;
  private statsListeners = new Set<StatsListener>();
  private stats: AdStats = loadAdStats();
  private initialized = false;
  private bannerActive = false;
  private interstitialReady = false;
  private rewardedReady = false;

  public async initialize(removeAds: boolean): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (!Capacitor.isNativePlatform()) return;

    try {
      await AdMob.initialize({
        initializeForTesting: ADMOB_CONFIG.isTesting,
      });

      if (!removeAds) {
        await this.showBanner();
        void this.preloadInterstitial();
      }
      void this.preloadRewarded();
    } catch {
      // Fail silently so gameplay is never blocked if offline / SDK init fails
    }
  }

  public async requestTrackingAuthorization(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const status = await AdMob.trackingAuthorizationStatus();
      if (status.status === 'notDetermined') {
        await AdMob.requestTrackingAuthorization();
      }
    } catch {
      // Ignore on unsupported OS versions
    }
  }

  public async showBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform() || this.bannerActive) return;
    try {
      await AdMob.showBanner({
        adId: ADMOB_CONFIG.iosBannerId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: ADMOB_CONFIG.isTesting,
      });
      this.bannerActive = true;
    } catch {
      this.bannerActive = false;
    }
  }

  public async removeBanner(): Promise<void> {
    if (!Capacitor.isNativePlatform() || !this.bannerActive) return;
    try {
      await AdMob.removeBanner();
    } catch {
      // ignore
    } finally {
      this.bannerActive = false;
    }
  }

  private async preloadInterstitial(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await AdMob.prepareInterstitial({
        adId: ADMOB_CONFIG.iosInterstitialId,
        isTesting: ADMOB_CONFIG.isTesting,
      });
      this.interstitialReady = true;
    } catch {
      this.interstitialReady = false;
    }
  }

  private async preloadRewarded(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      await AdMob.prepareRewardVideoAd({
        adId: ADMOB_CONFIG.iosRewardedId,
        isTesting: ADMOB_CONFIG.isTesting,
      });
      this.rewardedReady = true;
    } catch {
      this.rewardedReady = false;
    }
  }

  public setModalListener(listener: AdModalListener | null): void {
    this.modalListener = listener;
  }

  public subscribeStats(listener: StatsListener): () => void {
    this.statsListeners.add(listener);
    listener(this.stats);
    return () => {
      this.statsListeners.delete(listener);
    };
  }

  public getStats(): AdStats {
    return this.stats;
  }

  public resetStats(): void {
    this.stats = {
      bannerImpressions: 0,
      interstitialViews: 0,
      rewardedViews: 0,
      estimatedRevenueUsd: 0,
    };
    persistAdStats(this.stats);
    this.notifyStats();
  }

  private notifyStats(): void {
    for (const cb of this.statsListeners) {
      cb({ ...this.stats });
    }
  }

  public recordBannerImpression(): void {
    this.stats = {
      ...this.stats,
      bannerImpressions: this.stats.bannerImpressions + 1,
      estimatedRevenueUsd: this.stats.estimatedRevenueUsd + SIM_ECPM.banner / 1000,
    };
    persistAdStats(this.stats);
    this.notifyStats();
  }

  public getInterstitialCooldownRemainingSec(): number {
    if (this.lastInterstitialAt === 0) return 0;
    const elapsed = Date.now() - this.lastInterstitialAt;
    return Math.max(0, Math.ceil((ADMOB_CONFIG.interstitialCooldownMs - elapsed) / 1000));
  }

  /**
   * Attempts to show an interstitial between levels, respecting:
   * - Remove Ads IAP
   * - Level 1-3 new-player grace period
   * - 90-second cooldown
   */
  public async maybeShowInterstitial(
    completedLevel: number,
    removeAds: boolean
  ): Promise<boolean> {
    if (removeAds) return false;
    if (completedLevel < ADMOB_CONFIG.minLevelForInterstitial) return false;

    const now = Date.now();
    if (
      this.lastInterstitialAt > 0 &&
      now - this.lastInterstitialAt < ADMOB_CONFIG.interstitialCooldownMs
    ) {
      return false;
    }

    if (Capacitor.isNativePlatform()) {
      try {
        if (!this.interstitialReady) {
          await this.preloadInterstitial();
        }
        if (!this.interstitialReady) return false;

        await new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            void dismissHandle.then((h) => h.remove());
            void failHandle.then((h) => h.remove());
            resolve();
          };
          const dismissHandle = AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish);
          const failHandle = AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish);

          void AdMob.showInterstitial().catch(finish);
        });

        this.lastInterstitialAt = Date.now();
        this.interstitialReady = false;
        void this.preloadInterstitial();
        return true;
      } catch {
        this.interstitialReady = false;
        void this.preloadInterstitial();
        return false;
      }
    }

    if (!this.modalListener) return false;

    const shown = await new Promise<boolean>((resolve) => {
      this.modalListener?.({
        type: 'interstitial',
        placement: `After Level ${completedLevel}`,
        durationSec: 3,
        resolve: (ok) => {
          this.modalListener?.(null);
          resolve(ok);
        },
      });
    });

    if (shown) {
      this.lastInterstitialAt = Date.now();
      this.stats = {
        ...this.stats,
        interstitialViews: this.stats.interstitialViews + 1,
        estimatedRevenueUsd: this.stats.estimatedRevenueUsd + SIM_ECPM.interstitial / 1000,
      };
      persistAdStats(this.stats);
      this.notifyStats();
    }
    return shown;
  }

  /**
   * Shows a voluntary Rewarded Video Ad (always available even if user bought Remove Ads).
   * Returns true ONLY if user watched until the reward is granted.
   */
  public async showRewarded(placement: string): Promise<boolean> {
    if (Capacitor.isNativePlatform()) {
      try {
        if (!this.rewardedReady) {
          await this.preloadRewarded();
        }
        if (!this.rewardedReady) return false;

        const earned = await new Promise<boolean>((resolve) => {
          let rewarded = false;
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            void rewardHandle.then((h) => h.remove());
            void dismissHandle.then((h) => h.remove());
            void failHandle.then((h) => h.remove());
            resolve(rewarded);
          };

          const rewardHandle = AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
            rewarded = true;
          });
          const dismissHandle = AdMob.addListener(RewardAdPluginEvents.Dismissed, finish);
          const failHandle = AdMob.addListener(RewardAdPluginEvents.FailedToShow, finish);

          void AdMob.showRewardVideoAd()
            .then(() => {
              rewarded = true;
            })
            .catch(finish);
        });

        this.rewardedReady = false;
        void this.preloadRewarded();
        return earned;
      } catch {
        this.rewardedReady = false;
        void this.preloadRewarded();
        return false;
      }
    }

    if (!this.modalListener) return false;

    const earned = await new Promise<boolean>((resolve) => {
      this.modalListener?.({
        type: 'rewarded',
        placement,
        durationSec: 4,
        resolve: (ok) => {
          this.modalListener?.(null);
          resolve(ok);
        },
      });
    });

    if (earned) {
      this.stats = {
        ...this.stats,
        rewardedViews: this.stats.rewardedViews + 1,
        estimatedRevenueUsd: this.stats.estimatedRevenueUsd + SIM_ECPM.rewarded / 1000,
      };
      persistAdStats(this.stats);
      this.notifyStats();
    }
    return earned;
  }
}

export const adService = new AdService();
