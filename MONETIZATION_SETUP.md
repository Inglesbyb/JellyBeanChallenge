# 💰 Jelly Bean: 60s Challenge — `v1.2.0` AdMob + £0.99 Ad-Free Setup Checklist

Everything in the code (`src/engine/monetization.js`, `src/engine/store.js`, `src/engine/Reel.js`, `android/`) is wired with live AdMob IDs and compiles right away.

Follow these steps to roll out `v1.2.0` (`versionCode 3`) to Google Play:

---

## 1. Set Up Your Google AdMob Account & Real Ad Unit IDs
1. Go to [Google AdMob](https://admob.google.com/) and sign in (use `jellybeanzgame@gmail.com` or your developer Google account).
2. Click **Apps -> Add app** -> Platform: **Android** -> search/link **Jelly Bean: 60s Challenge** (`com.jellybean.challenge`).
3. Copy your **App ID** (`ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY`) and paste it into:
   - [`android/app/src/main/res/values/strings.xml`](android/app/src/main/res/values/strings.xml) (`admob_app_id`).
4. Inside AdMob, create **two Ad Units**:
   - **Interstitial** (skip after 5s allowed — default in AdMob) -> copy Unit ID
   - **Rewarded** (15–30s opt-in video for Revive / 2× RP) -> copy Unit ID
5. Open [`src/engine/monetization.js`](src/engine/monetization.js):
   - Change `USE_TEST_ADS: true` to `USE_TEST_ADS: false`
   - Paste your two live Unit IDs into `LIVE_INTERSTITIAL_ID` and `LIVE_REWARDED_ID`.
6. *(Recommended for UK/EU GDPR)* In AdMob -> **Privacy & messaging -> European regulations (GDPR)**, create and publish your default consent message so Google's UMP SDK can display it automatically.

---

## 2. Create the £0.99 "Remove Ads" Product in Google Play Console
1. Wait until your Payments / Merchant profile is verified under **Play Console -> Setup -> Payments profile** (required before selling IAPs).
2. Open **Play Console -> Monetize with Play -> Products -> In-app products**.
3. Click **Create product** with these exact settings:
   - **Product ID:** `remove_ads_forever` *(MUST match `PRODUCT_REMOVE_ADS` in `src/engine/monetization.js`)*
   - **Name:** `Ad-Free VIP Pass (Remove Ads)`
   - **Description:** `Removes all end-of-run ads forever and unlocks instant Revives & 2x Rank Points without watching ads.`
   - **Price:** Click **Set price** -> set default price (`£0.99` / `$0.99` tier -> auto-converts across regions) and click **Save & Activate**.

---

## 3. Update App Content & Data Safety in Play Console (`v1.2.0`)
Before promoting your `v1.2.0` `.aab` (`versionCode 3`) to Production, update these Play Console declarations to avoid policy rejection:
1. **App content -> Ads:** Switch to **Yes, my app contains ads**.
2. **App content -> Data safety:** Update per [`DATA_SAFETY_GUIDE.md`](DATA_SAFETY_GUIDE.md) (declare AdMob Device/Advertising ID, approximate IP location, diagnostics, and Play Billing purchase history).
3. **App content -> Privacy Policy:** Host your updated [`public/privacy.html`](public/privacy.html) / [`PRIVACY_POLICY.md`](PRIVACY_POLICY.md).
4. **App content -> Target Audience:** Make sure target audience fits your AdMob setting (currently `MaxAdContentRating.General`, ages 13+ or mixed general audience with UMP).

---

## 4. Build the Signed `.aab` via GitHub Actions
Push your commits to GitHub and download the new `JellyBean-PlayStore-Release-AAB` artifact from `.github/workflows/build-release.yml` (which compiles with Java 21 + Android SDK 36 + Gradle automatically), then upload `v1.2.0` (`versionCode 3`) to **Internal testing** first to create `remove_ads_forever`, then promote to **Production**.

---

### Implemented Pacing Rules (Already Baked Into Code)
- **End-of-run Interstitials ONLY:** Never fires mid-gauntlet (`alive.length > 0`) and **skipped automatically on Stage Clears / Boss Wins**.
- **2-Minute First-Session Grace Period** + **2.5-Minute Cooldown** (also resets cleanly whenever a player watches an opt-in Rewarded ad) + **Max 4 per session**.
- **£0.99 Ad-Free Buyers (`remove_ads_forever`):** Zero forced ads forever + **Instant Revives & Instant 2× RP** without watching rewarded videos.
