# Hướng Dẫn Đưa **Boba Sort ASMR** Lên iOS App Store (Từ Máy Windows)

## 1. Chạy chơi thử & test kiếm tiền ngay trên Windows

```powershell
cd "d:\Confidential\Practical\IOS Games\boba-sort-asmr"
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.
* Nhấn biểu tượng **Bánh răng (Settings)** để xem bảng **Monetization Simulator** (số lượt Banner, Interstitial, Rewarded Video, ước tính doanh thu theo eCPM Mỹ, nhảy nhanh sang Level 4+ hoặc Mystery Level 6 để test).
* Nhấn biểu tượng **Shop** để test mua giao diện bằng xu và thử luồng IAP **Remove Ads ($2.99)**.

---

## 2. Gắn Google AdMob & StoreKit thật cho bản iOS

### Bước A: Cài plugin Native Capacitor
```powershell
npm install @capacitor/ios @capacitor-community/admob
npm run build
npx cap add ios
npx cap sync ios
```

### Bước B: Tạo tài khoản & mã Ad Unit trên Google AdMob
1. Đăng ký [Google AdMob](https://admob.google.com/) và tạo App nền tảng **iOS**.
2. Tạo 3 đơn vị quảng cáo (*Ad Units*):
   * **Banner** (Adaptive Banner — đặt dưới đáy màn hình)
   * **Interstitial** (giữa các màn từ Level 4+, cách nhau >= 90s)
   * **Rewarded Video** (cho nút `+1 Cup`, `Hint`, `Undo`, `3x Coins`)
3. Thay 3 mã test trong `src/services/adService.ts` (`ADMOB_CONFIG`) bằng mã thật của bạn.
4. Khi xuất bản, nhớ tạo file `app-ads.txt` trên website/GitHub Pages gắn trong trang Developer Website của App Store Connect (bắt buộc để AdMob phân phối quảng cáo giá cao).

### Bước C: Cấu hình `ios/App/App/Info.plist` (Bắt buộc với Apple)
Thêm các khóa sau vào `Info.plist`:
* `GADApplicationIdentifier`: Mã App ID của AdMob (`ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy`).
* `NSUserTrackingUsageDescription`: Thông điệp xin quyền ATT, ví dụ:
  `"This identifier will be used to deliver personalized ads that keep Boba Sort ASMR free."`
* `SKAdNetworkItems`: Danh sách SKAdNetwork ID chính thức từ tài liệu Google Mobile Ads iOS.

### Bước D: Gắn IAP "Remove Ads" thật
* Tạo sản phẩm Non-Consumable `com.indie.bobasortasmr.remove_ads` ($2.99) trên **App Store Connect**.
* Khuyên dùng **RevenueCat** (`@revenuecat/purchases-capacitor`) để xử lý hóa đơn StoreKit và nút **Restore Purchases** nhanh, miễn phí dưới $2,500 MTR/tháng.

---

## 3. Build file `.ipa` và đẩy lên App Store từ Windows (Không cần mua Mac)

Vì Apple yêu cầu Xcode trên macOS để ký chứng chỉ và build `.ipa`, bạn có 2 cách:
1. **Codemagic CI/CD (khuyên dùng cho người dùng Windows):**
   * Đẩy repo lên GitHub.
   * Kết nối với [Codemagic](https://codemagic.io/) (có gói miễn phí 500 phút build macOS/tháng).
   * Kết nối Apple Developer Account ($99/năm) -> Codemagic tự chạy `npm run build`, `npx cap sync ios`, build `.ipa` bằng Xcode đám mây và đẩy thẳng lên **TestFlight / App Store Connect**.
2. **Dùng máy Mac / thuê Mac Cloud (MacStadium / MacinCloud):** Mở `ios/App/App.xcworkspace` bằng Xcode -> **Product -> Archive -> Distribute App**.

---

## 4. Checklist tránh bị Apple từ chối (App Review)
- [ ] Không chèn Interstitial ở Level 1–3; không đặt nút booster dính sát Banner.
- [ ] Có nút **Restore Purchases** hoạt động trong Shop (Apple bắt buộc nếu có IAP).
- [ ] Có trang **Privacy Policy** (có thể host miễn phí trên GitHub Pages).
- [ ] Chuẩn bị bộ **Screenshots 6.9" (iPhone 16 Pro Max)** và **6.5"** bắt mắt, nêu rõ tính năng: *"ASMR Pour Sounds"*, *"1,000+ Solvable Puzzles"*, *"Play Offline"*.
