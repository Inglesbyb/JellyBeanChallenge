# Privacy Policy for Jelly Bean: 60s Challenge

**Last Updated & Effective Date:** December 6, 2026  
**Application Name:** Jelly Bean: 60s Challenge  
**Package Identifier:** `com.jellybean.challenge`  

---

## 1. Introduction

Welcome to **Jelly Bean: 60s Challenge** ("the Game", "we", "our", or "us"). We respect your privacy and are committed to protecting it. This Privacy Policy explains how local storage, optional advertising, and in-app purchases operate when you use our mobile application on Android and web platforms.

**Our Core Privacy Promise:**  
We do not require account sign-ins or run proprietary tracking servers. Gameplay progression lives locally on your device, while ads and billing (when enabled) are handled strictly by Google AdMob (with Google UMP consent) and Google Play Billing.

---

## 2. Information We Do NOT Collect Directly

We do not ask for or collect directly:
- **No Personal Identifiers:** No names, email addresses, phone numbers, postal addresses, or usernames.
- **No Account Registration:** The game uses a guest profile generated entirely on your device.
- **No Precise Location Data:** We do not access or collect GPS location data.
- **No Direct Financial Storage:** Payment cards and billing details are handled solely by Google Play Billing; we never receive or store payment credentials.
- **No Sensor or Media Access:** We do not access your camera, microphone, contacts, calendar, or photos.

---

## 3. Information Stored Locally on Your Device

To provide game functionality, save your progress, and remember your preferences, the Game stores the following data **locally on your device** (via device storage and browser `localStorage`):

1. **Guest Profile & Callsign:** The nickname you set (e.g. `Captain Bean`) and selected emoji avatar.
2. **Gameplay Progression & Statistics:** Lifetime points, cycles survived, individual mini-game high scores, and stages cleared.
3. **Mascot Closet Unlocks:** Equipped skins and hats unlocked through gameplay milestones.
4. **Daily Seed Progress:** Current day seed completion record, daily medal tier (Gold, Silver, Bronze), and active daily streak.
5. **Game Preferences:** SFX sound volume slider, haptic vibration toggle, and screen shake toggle.

**Important:** This data resides exclusively in your device's sandboxed local storage. It is never uploaded to external servers, cloud databases, or third-party networks.

---

## 4. Third-Party Services & SDKs

- **Advertising & Consent (Google AdMob & Google UMP):** The free tier of v1.2.0+ integrates Google AdMob to display end-of-run interstitial ads and optional user-initiated rewarded video ads. Google AdMob and the User Messaging Platform (UMP) SDK may process your Android Advertising ID (GAID), approximate IP-based region, diagnostics, and ad interaction events in accordance with your regional consent choices and [Google's Privacy Policy](https://policies.google.com/privacy). Players who purchase the Ad-Free VIP Pass no longer receive end-of-run ads. Players in the EEA/UK can change consent anytime via **Settings > Ad Privacy Options**.
- **In-App Purchases (Google Play Billing):** Optional non-consumable purchases (such as removing ads forever) are processed directly by Google Play Billing (`com.android.billingclient`).
- **Native Hardware APIs:** Standard open-source Capacitor plugins (`@capacitor/app`, `@capacitor/haptics`, `@capacitor/status-bar`) communicate locally with your device's vibration hardware and system navigation buttons.

---

## 5. Sharing Feature (Web Share API)

When you choose to use the optional "📸 SHARE RUN POSTER" or "📸 SHARE DAILY RECORD" feature:
- The poster image is rendered dynamically on your device's canvas.
- If you tap "Share", the native operating system share dialog (`navigator.share`) opens, allowing **you** to select where to send the image (such as messaging apps or social networks).
- We have no access to your recipient list, message text, or shared files. If you do not tap the share button, no share action occurs.

---

## 6. Children's Privacy (COPPA & GDPR-K Compliance)

**Jelly Bean: 60s Challenge** is designed as a family-friendly arcade game suitable for players of all ages, including children.

- We comply fully with the **Children's Online Privacy Protection Act (COPPA)** and the **General Data Protection Regulation (GDPR-K)**.
- We do not knowingly collect, solicit, or maintain personal information from children under the age of 13 (or under 16 in the European Economic Area).
- Because no personal data is collected from any user, parents can be confident that their children's privacy is preserved.

---

## 7. How to Delete Your Data

Because all game data is stored locally on your device, you have complete and immediate control over it at all times:

1. **In-App Reset:** In the main menu, click **"Start fresh run"** to reset current session progress.
2. **Complete Data Deletion (Android):**
   - Open your Android device **Settings**.
   - Navigate to **Apps & notifications** (or **App Management**) > **Jelly Bean: 60s Challenge**.
   - Tap **Storage & cache**.
   - Tap **Clear Storage** (or **Clear Data**).  
   *This immediately wipes all local profile data, unlocked skins, and scores permanently.*
3. **Uninstalling the App:** Uninstalling the app from your device automatically deletes all associated local data.

---

## 8. Security

Because we do not transmit or store personal information on servers, there is no risk of remote server breaches compromising your personal data. Local data is protected by Android's application sandboxing architecture.

---

## 9. Changes to This Privacy Policy

We may periodically update this Privacy Policy. Any updates will be posted here with a revised "Last Updated" date. Continued use of the Game following any changes signifies your acceptance of the updated policy.

---

## 10. Contact Us

If you have any questions, suggestions, or concerns regarding this Privacy Policy or the Game's privacy practices, please contact us at:

- **Developer:** Jelly Bean Studios
- **Email:** `jellybeanzgame@gmail.com`  
- **Project Repository:** `https://github.com/Inglesbyb/JellyBeanChallenge`
