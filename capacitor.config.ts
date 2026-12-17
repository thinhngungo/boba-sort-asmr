import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.indie.bobasortasmr',
  appName: 'Boba Sort ASMR',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: false,
    preferredContentMode: 'mobile',
  },
  plugins: {
    // Configure @capacitor-community/admob here once installed for iOS production
  },
};

export default config;
