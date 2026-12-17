<p align="center">
  <img src="./assets/icon-1024.png" alt="Boba Sort ASMR Icon" width="128" />
</p>

<h1 align="center">Boba Sort ASMR</h1>

<p align="center">
  Cozy offline liquid-sorting puzzle game for iOS — built with React, TypeScript, Web Audio ASMR &amp; Capacitor.
</p>

---

## Gameplay Preview

<p align="center">
  <img src="./assets/screenshots/01-gameplay-iphone.png" alt="Boba Sort ASMR Gameplay" width="280" />
</p>

## Key Features
- **Authentic ASMR Sound & Taptics:** Procedural Web Audio pouring bubbles, glass clinks, dome-lid pops, and iOS haptic feedback (`@capacitor/haptics`).
- **12 Café Flavors:** Brown Sugar Boba with tapioca pearls, Matcha Latte, Strawberry Milk, Taro, Mango Pomelo, Butterfly Pea, Peach Oolong, and more.
- **1,000+ Solvable Levels:** Deterministic level generator verified by a DFS solver, including **Hard** levels and **Mystery (`?`)** layers.
- **Monetization Ready:** Integrated **Google AdMob** (`Banner`, `Interstitial` from Level 4+ with 90s cooldown, and `Rewarded Video` boosters: `+1 Cup`, `Undo`, `Hint`, `3x Coins`), plus iOS **ATT** prompt.
- **Offline First & PWA:** Works 100% offline with café themes and glassware shop unlocked via in-game coins.

---

## Build & Upload to App Store (macOS / Xcode)

```bash
git clone https://github.com/thinhngungo/boba-sort-asmr.git
cd boba-sort-asmr
npm install
npm run build
npx cap sync ios
cd ios/App && pod install && open App.xcworkspace
```

1. In **Xcode**, select target **App → Signing & Capabilities**, choose your **Apple Developer Team**, and set a unique **Bundle Identifier** if needed.
2. Select **Any iOS Device (arm64)** → **Product → Archive → Distribute App → App Store Connect**.
3. Copy the App Store title, subtitle, keywords, and description from [`APP_STORE_METADATA.md`](./APP_STORE_METADATA.md).

---

## Run Locally on Windows (Dev Preview)
Double-click [`Chay_Game.bat`](./Chay_Game.bat) or run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`, press `F12` → `Ctrl + Shift + M`, and choose **iPhone 14 Pro Max / 15 Pro** to preview in portrait mobile mode.
