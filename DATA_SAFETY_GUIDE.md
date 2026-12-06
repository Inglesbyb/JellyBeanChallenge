# Google Play Console — Data Safety & Content Rating Guide

**Application:** Jelly Bean: 60s Challenge  
**Package:** `com.jellybean.challenge`  
**Privacy Policy URL:** `https://inglesbyb.github.io/JellyBeanChallenge/privacy.html` (or your custom domain/GitHub Pages URL)  

When publishing **Jelly Bean: 60s Challenge** in Google Play Console under **Policy > Data Safety** and **App Content**, use the exact answers below to pass automated and manual Google Play Store compliance reviews without rejection.

---

## 1. Data Safety Questionnaire

### Section 1: Data Collection and Security (`v1.2.0+` with AdMob & Billing)
| Question | Answer | Notes |
| :--- | :--- | :--- |
| **Does your app collect or share any of the required user data types?** | **Yes** | Required because Google AdMob (`play-services-ads`) & Google Play Billing automatically collect/share Device ID (Advertising ID/GAID), approximate IP location, diagnostics, and purchase history for ads, consent, and fraud prevention. Your own code still keeps high scores & callsigns 100% local. |
| **Is all of the user data collected by your app encrypted in transit?** | **Yes** | Google Mobile Ads SDK, UMP SDK, and Google Play Billing encrypt all traffic over HTTPS/TLS. |
| **Do you provide a way for users to request that their data is deleted?** | **Yes** | Users can delete all locally saved data anytime via Android Settings (`Clear Storage`) or reset in-game; ad consent can be changed under Settings -> **Ad Privacy Options**. |

### Section 2: Data Types Collected / Shared by Google SDKs
- **Location (Approximate):** Collected / Shared by Google AdMob for region/consent routing and ads (no GPS/precise location).
- **Personal info:** None collected directly.
- **Financial info (Purchase history):** Collected by **Google Play Billing** when players purchase the £0.99 Ad-Free VIP Pass.
- **App activity / App interactions & Diagnostics (Crash logs / Performance):** Automatically collected by Google AdMob / Play Services for ad delivery & stability.
- **Device or other IDs (Android Advertising ID / GAID):** Collected / Shared by **Google AdMob** for advertising, analytics, and fraud prevention (gated by UMP consent in UK/EEA).

---

## 2. Advertising & Monetization Declaration

| Question | Answer | Explanation |
| :--- | :--- | :--- |
| **Does your app contain advertisements?** | **Yes** | Uses Google AdMob (`@capacitor-community/admob` v8) for skippable end-of-run interstitials (after 2-min honeymoon + 2.5-min cooldown) and opt-in rewarded videos (Revive / 2× RP). |
| **Does your app offer In-App Purchases?** | **Yes** | Non-consumable SKU `remove_ads_forever` (`£0.99`) via Google Play Billing Library 8+ (`@capgo/native-purchases`). |

---

## 3. App Access / Login Credentials

| Question | Answer |
| :--- | :--- |
| **Are all functions in your app available without special access restrictions?** | **Yes, all functionality is available without restrictions** |
| Notes for review team | *No login, password, or subscription is required. All 21 World 1 mini-games and stages are playable for free without accounts, with an optional £0.99 Ad-Free Pass (`remove_ads_forever`) and opt-in rewarded ads.* |

---

## 4. Target Audience and Content (COPPA)

| Question | Recommended Answer | Rationale |
| :--- | :--- | :--- |
| **Target Age Groups** | **13–15, 16–17, 18 and over** (or include **Under 13** if participating in the Designed for Families program) | Targeting general audiences (13+) allows the fastest store approval path. The game collects zero personal data, making it compliant with children's privacy regardless. |
| **Could your store listing unintentionally appeal to children under 13?** | **Yes** (if colorful cartoon mascots are highlighted) | Google will ensure your listing adheres to family policies. |

---

## 5. Government, Health, & Financial Features

- **Government Apps:** No
- **Financial Services / Crypto:** No
- **Health / Medical / COVID-19:** No
- **News App:** No

---

## 6. Privacy Policy Link for Store Listing

Enter your hosted Privacy Policy URL in the Google Play Console under:
**Policy > Privacy Policy > Privacy Policy URL**
- Example: `https://raw.githubusercontent.com/Inglesbyb/JellyBeanChallenge/main/public/privacy.html` or your hosted GitHub Pages / web URL.
- The policy is also bundled offline inside the app at `/privacy.html` and available directly in the Settings modal.
