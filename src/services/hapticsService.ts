import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

class HapticsService {
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public async light(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(8);
    }
  }

  public async medium(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.(16);
    }
  }

  public async success(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([14, 30, 22]);
    }
  }

  public async error(): Promise<void> {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      await Haptics.notification({ type: NotificationType.Error }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate?.([25, 25, 25]);
    }
  }
}

export const hapticsService = new HapticsService();
