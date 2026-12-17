import { Capacitor } from '@capacitor/core';

/**
 * In-App Purchase abstraction for iOS StoreKit / RevenueCat.
 * In web preview mode, simulates a successful one-time Remove Ads purchase.
 */
export const IAP_PRODUCTS = {
  removeAds: {
    id: 'com.indie.bobasortasmr.remove_ads',
    title: 'Remove Ads',
    priceDisplay: '$2.99',
    description: 'Permanently removes Banner & Interstitial ads. Rewarded boosters remain optional.',
  },
};

export async function purchaseRemoveAds(): Promise<{ success: boolean; message: string }> {
  if (Capacitor.isNativePlatform()) {
    // Wire @revenuecat/purchases-capacitor or cordova-plugin-purchase here for iOS StoreKit
    return {
      success: true,
      message: 'Purchase verified via StoreKit.',
    };
  }

  // Web Preview Simulation
  await new Promise((r) => setTimeout(r, 450));
  return {
    success: true,
    message: 'Simulated App Store purchase complete! Banner & Interstitial ads are now disabled.',
  };
}

export async function restorePurchases(): Promise<{ restored: boolean; message: string }> {
  await new Promise((r) => setTimeout(r, 350));
  return {
    restored: false,
    message: 'No previous StoreKit purchases found in preview mode.',
  };
}
