// Native Android AdMob (+ UMP consent) & Google Play Billing v8+ (99p Ad-Free Pass) manager.
// Safely no-ops on web browsers / SSR tests while preserving Rewarded & VIP testing in Dev/Admin mode.
import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  MaxAdContentRating,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import { store } from './store.js';

export const MONETIZATION_CONFIG = {
  // Live Google AdMob IDs configured for Jelly Bean: 60s Challenge (v1.2.0)
  USE_TEST_ADS: false,
  TEST_INTERSTITIAL_ID: 'ca-app-pub-3940256099942544/1033173712',
  TEST_REWARDED_ID: 'ca-app-pub-3940256099942544/5224354917',
  LIVE_INTERSTITIAL_ID: 'ca-app-pub-9692535441077902/7942755847',
  LIVE_REWARDED_ID: 'ca-app-pub-9692535441077902/8624127177',

  // Google Play Console non-consumable product ID (set price to £0.99 / $0.99 Tier in Play Console)
  PRODUCT_REMOVE_ADS: 'remove_ads_forever',
  DEFAULT_PRICE_LABEL: '£0.99',

  // Retention-first forced interstitial pacing (end-of-run only, never mid-reel)
  FIRST_SESSION_GRACE_MS: 120_000,   // No forced ads in the first 2 minutes of play
  INTERSTITIAL_COOLDOWN_MS: 150_000, // At least 2.5 minutes between forced ads (or after rewarded ad)
  MAX_INTERSTITIALS_PER_SESSION: 4,
};

function isNative() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function getInterstitialId() {
  return MONETIZATION_CONFIG.USE_TEST_ADS
    ? MONETIZATION_CONFIG.TEST_INTERSTITIAL_ID
    : MONETIZATION_CONFIG.LIVE_INTERSTITIAL_ID;
}

function getRewardedId() {
  return MONETIZATION_CONFIG.USE_TEST_ADS
    ? MONETIZATION_CONFIG.TEST_REWARDED_ID
    : MONETIZATION_CONFIG.LIVE_REWARDED_ID;
}

function isPurchasedTx(tx) {
  if (!tx || tx.productIdentifier !== MONETIZATION_CONFIG.PRODUCT_REMOVE_ADS) return false;
  if (tx.purchaseState !== undefined && tx.purchaseState !== null) {
    return String(tx.purchaseState) === '1';
  }
  return Boolean(tx.transactionId || tx.purchaseToken);
}

class MonetizationManager {
  constructor() {
    this._initialized = false;
    this._initPromise = null;
    this._canRequestAds = false;
    this._privacyOptionsRequired = false;
    this._interstitialReady = false;
    this._rewardedReady = false;
    this._loadingInterstitial = false;
    this._loadingRewarded = false;
    this._billingSupported = false;
    this._adFreeProduct = null;
    this._priceLabel = MONETIZATION_CONFIG.DEFAULT_PRICE_LABEL;

    this._sessionStartMs = Date.now();
    this._lastAdShownMs = 0;
    this._interstitialsThisSession = 0;
    this._onStatusChange = null;
    this._onAudioSuspend = null;
  }

  configureCallbacks({ onStatusChange, onAudioSuspend } = {}) {
    if (onStatusChange) this._onStatusChange = onStatusChange;
    if (onAudioSuspend) this._onAudioSuspend = onAudioSuspend;
  }

  _notify() {
    if (this._onStatusChange) {
      try {
        this._onStatusChange(this.getStatusSnapshot());
      } catch (e) {
        console.warn('monetization status listener failed', e);
      }
    }
  }

  _setAudioSuspended(suspended) {
    if (this._onAudioSuspend) {
      try {
        this._onAudioSuspend(Boolean(suspended));
      } catch (e) {
        console.warn('audio suspend hook failed', e);
      }
    }
  }

  isAdFree() {
    return store.isAdFree();
  }

  getPriceLabel() {
    return this._priceLabel || MONETIZATION_CONFIG.DEFAULT_PRICE_LABEL;
  }

  isPrivacyOptionsRequired() {
    return this._privacyOptionsRequired;
  }

  getStatusSnapshot() {
    return {
      native: isNative(),
      adFree: this.isAdFree(),
      priceLabel: this.getPriceLabel(),
      billingReady: this._billingSupported,
      canRequestAds: this._canRequestAds,
      rewardedReady: this._rewardedReady,
      privacyOptionsRequired: this._privacyOptionsRequired,
    };
  }

  async init() {
    if (this._initialized) return;
    if (this._initPromise) return this._initPromise;
    this._initPromise = this._doInit().finally(() => {
      this._initialized = true;
    });
    return this._initPromise;
  }

  async _doInit() {
    if (!isNative()) {
      this._notify();
      return;
    }

    await Promise.allSettled([this._initBilling(), this._initAdMob()]);
    this._notify();
  }

  async _initBilling() {
    try {
      const { isBillingSupported } = await NativePurchases.isBillingSupported();
      this._billingSupported = Boolean(isBillingSupported);
      if (!this._billingSupported) return;

      await NativePurchases.addListener('transactionUpdated', (tx) => {
        if (isPurchasedTx(tx)) {
          store.setAdFree(true, { productId: tx.productIdentifier });
          this._notify();
        }
      });

      const [{ products }, { purchases }] = await Promise.all([
        NativePurchases.getProducts({
          productIdentifiers: [MONETIZATION_CONFIG.PRODUCT_REMOVE_ADS],
          productType: PURCHASE_TYPE.INAPP,
        }).catch(() => ({ products: [] })),
        NativePurchases.getPurchases({
          productType: PURCHASE_TYPE.INAPP,
        }).catch(() => ({ purchases: [] })),
      ]);

      const match = (products || []).find((p) => p.identifier === MONETIZATION_CONFIG.PRODUCT_REMOVE_ADS);
      if (match) {
        this._adFreeProduct = match;
        if (match.priceString) this._priceLabel = match.priceString;
      }

      if ((purchases || []).some(isPurchasedTx)) {
        store.setAdFree(true, { restoredAt: Date.now() });
      }
    } catch (err) {
      console.warn('NativePurchases init skipped/failed:', err);
    }
  }

  async _initAdMob() {
    try {
      let consentInfo = await AdMob.requestConsentInfo();
      if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
        consentInfo = await AdMob.showConsentForm();
      }
      this._canRequestAds = Boolean(consentInfo.canRequestAds);
      this._privacyOptionsRequired = consentInfo.privacyOptionsRequirementStatus === 'REQUIRED';

      if (!this._canRequestAds) return;

      await AdMob.initialize({
        initializeForTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        maxAdContentRating: MaxAdContentRating.General,
      });

      await this._registerAdListeners();
      this.preloadAds();
    } catch (err) {
      console.warn('AdMob init skipped/failed:', err);
    }
  }

  async _registerAdListeners() {
    await Promise.allSettled([
      AdMob.addListener(InterstitialAdPluginEvents.Loaded, () => {
        this._interstitialReady = true;
        this._loadingInterstitial = false;
      }),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, () => {
        this._interstitialReady = false;
        this._loadingInterstitial = false;
      }),
      AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
        this._interstitialReady = false;
        this._setAudioSuspended(false);
        this.preloadInterstitial();
      }),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => {
        this._interstitialReady = false;
        this._setAudioSuspended(false);
      }),
      AdMob.addListener(RewardAdPluginEvents.Loaded, () => {
        this._rewardedReady = true;
        this._loadingRewarded = false;
        this._notify();
      }),
      AdMob.addListener(RewardAdPluginEvents.FailedToLoad, () => {
        this._rewardedReady = false;
        this._loadingRewarded = false;
        this._notify();
      }),
      AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
        this._rewardedReady = false;
        this._setAudioSuspended(false);
        this.preloadRewarded();
      }),
      AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
        this._rewardedReady = false;
        this._setAudioSuspended(false);
        this._notify();
      }),
    ]);
  }

  preloadAds() {
    if (!isNative() || !this._canRequestAds) return;
    if (!this.isAdFree()) this.preloadInterstitial();
    this.preloadRewarded();
  }

  async preloadInterstitial() {
    if (!isNative() || !this._canRequestAds || this.isAdFree()) return false;
    if (this._interstitialReady || this._loadingInterstitial) return this._interstitialReady;
    this._loadingInterstitial = true;
    try {
      await AdMob.prepareInterstitial({
        adId: getInterstitialId(),
        isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        immersiveMode: true,
      });
      this._interstitialReady = true;
      return true;
    } catch {
      this._interstitialReady = false;
      return false;
    } finally {
      this._loadingInterstitial = false;
    }
  }

  async preloadRewarded() {
    if (!isNative() || !this._canRequestAds) return false;
    if (this._rewardedReady || this._loadingRewarded) return this._rewardedReady;
    this._loadingRewarded = true;
    try {
      await AdMob.prepareRewardVideoAd({
        adId: getRewardedId(),
        isTesting: MONETIZATION_CONFIG.USE_TEST_ADS,
        immersiveMode: true,
      });
      this._rewardedReady = true;
      this._notify();
      return true;
    } catch {
      this._rewardedReady = false;
      return false;
    } finally {
      this._loadingRewarded = false;
    }
  }

  /**
   * Shows a short end-of-run interstitial ONLY when:
   * - Running natively on Android and user is not Ad-Free
   * - Run was NOT a first-time Boss celebration (never interrupt Story Ending / Stage Unlock celebration)
   * - Past the 2-minute honeymoon grace window & >= 2.5 min cooldown since last ad/rewarded
   * - Below per-session cap
   */
  async maybeShowEndOfRunInterstitial({ skipCelebration = false } = {}) {
    if (this.isAdFree() || skipCelebration || !isNative() || !this._canRequestAds) {
      return false;
    }
    const now = Date.now();
    if (now - this._sessionStartMs < MONETIZATION_CONFIG.FIRST_SESSION_GRACE_MS) {
      return false;
    }
    if (this._interstitialsThisSession >= MONETIZATION_CONFIG.MAX_INTERSTITIALS_PER_SESSION) {
      return false;
    }
    if (this._lastAdShownMs > 0 && now - this._lastAdShownMs < MONETIZATION_CONFIG.INTERSTITIAL_COOLDOWN_MS) {
      return false;
    }
    if (!this._interstitialReady) {
      this.preloadInterstitial();
      return false;
    }

    this._setAudioSuspended(true);
    try {
      await AdMob.showInterstitial();
      this._lastAdShownMs = Date.now();
      this._interstitialsThisSession += 1;
      return true;
    } catch (err) {
      console.warn('Interstitial show failed:', err);
      return false;
    } finally {
      this._interstitialReady = false;
      this._setAudioSuspended(false);
      this.preloadInterstitial();
    }
  }

  /**
   * Runs an opt-in rewarded perk:
   * - If the player bought the 99p Ad-Free pass, perks unlock INSTANTLY with zero ads!
   * - On Android free tier, displays an AdMob Rewarded Video and grants only if earned.
   * - In local Dev/Admin browser mode, simulates an instant reward grant for QA testing.
   */
  async claimRewardedPerk({ allowDevFallback = false } = {}) {
    if (this.isAdFree()) {
      return { granted: true, vipInstant: true };
    }

    if (!isNative()) {
      if (allowDevFallback) {
        return { granted: true, simulated: true };
      }
      return { granted: false, reason: 'android_only' };
    }

    if (!this._canRequestAds) {
      return { granted: false, reason: 'consent_unavailable' };
    }

    if (!this._rewardedReady) {
      await this.preloadRewarded();
    }
    if (!this._rewardedReady) {
      return { granted: false, reason: 'ad_not_ready' };
    }

    this._setAudioSuspended(true);
    try {
      const rewardItem = await AdMob.showRewardVideoAd();
      if (rewardItem) {
        // Rewarded ad shields the player from forced interstitials for the full cooldown window
        this._lastAdShownMs = Date.now();
        return { granted: true, rewardItem };
      }
      return { granted: false, reason: 'dismissed_early' };
    } catch (err) {
      console.warn('Rewarded ad failed/cancelled:', err);
      return { granted: false, reason: 'cancelled' };
    } finally {
      this._rewardedReady = false;
      this._setAudioSuspended(false);
      this.preloadRewarded();
      this._notify();
    }
  }

  async purchaseRemoveAds({ allowDevFallback = false } = {}) {
    if (this.isAdFree()) {
      return { ok: true, alreadyOwned: true };
    }

    if (!isNative()) {
      if (allowDevFallback) {
        store.setAdFree(true, { devSimulated: true });
        this._notify();
        return { ok: true, simulated: true };
      }
      return { ok: false, reason: 'store_only' };
    }

    try {
      if (!this._billingSupported) {
        const { isBillingSupported } = await NativePurchases.isBillingSupported();
        this._billingSupported = Boolean(isBillingSupported);
      }
      if (!this._billingSupported) {
        return { ok: false, reason: 'billing_unavailable' };
      }

      // Refresh product details immediately before purchase so Android offerToken is never stale
      const { products } = await NativePurchases.getProducts({
        productIdentifiers: [MONETIZATION_CONFIG.PRODUCT_REMOVE_ADS],
        productType: PURCHASE_TYPE.INAPP,
      });
      const freshProduct = (products || []).find(
        (p) => p.identifier === MONETIZATION_CONFIG.PRODUCT_REMOVE_ADS,
      ) || null;
      if (freshProduct) {
        this._adFreeProduct = freshProduct;
        if (freshProduct.priceString) {
          this._priceLabel = freshProduct.priceString;
        }
      }

      const opts = {
        productIdentifier: MONETIZATION_CONFIG.PRODUCT_REMOVE_ADS,
        productType: PURCHASE_TYPE.INAPP,
        isConsumable: false,
        autoAcknowledgePurchases: true,
      };
      if (freshProduct?.offerToken) {
        opts.offerToken = freshProduct.offerToken;
      }

      const tx = await NativePurchases.purchaseProduct(opts);
      if (isPurchasedTx(tx)) {
        store.setAdFree(true, { productId: tx.productIdentifier });
        this._notify();
        return { ok: true };
      }
      if (String(tx?.purchaseState) === '0') {
        return { ok: false, reason: 'pending' };
      }
      return { ok: false, reason: 'incomplete' };
    } catch (err) {
      const code = String(err?.code || '');
      if (code === 'ITEM_ALREADY_OWNED') {
        store.setAdFree(true, { restoredAt: Date.now() });
        this._notify();
        return { ok: true, restored: true };
      }
      if (code === 'USER_CANCELED') {
        return { ok: false, reason: 'cancelled' };
      }
      console.warn('Purchase failed:', err);
      return { ok: false, reason: code || 'failed' };
    }
  }

  async restorePurchases() {
    if (!isNative()) {
      return { restored: this.isAdFree(), reason: this.isAdFree() ? 'local' : 'store_only' };
    }
    try {
      await NativePurchases.restorePurchases().catch(() => {});
      const { purchases } = await NativePurchases.getPurchases({
        productType: PURCHASE_TYPE.INAPP,
      });
      const owned = (purchases || []).some(isPurchasedTx);
      if (owned) {
        store.setAdFree(true, { restoredAt: Date.now() });
        this._notify();
      }
      return { restored: owned };
    } catch (err) {
      console.warn('Restore purchases failed:', err);
      return { restored: false, reason: 'failed' };
    }
  }

  async showPrivacyOptions() {
    if (!isNative()) return false;
    try {
      await AdMob.showPrivacyOptionsForm();
      const info = await AdMob.requestConsentInfo();
      this._canRequestAds = Boolean(info.canRequestAds);
      this._privacyOptionsRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
      this._notify();
      if (this._canRequestAds) this.preloadAds();
      return true;
    } catch (err) {
      console.warn('Privacy options form failed:', err);
      return false;
    }
  }
}

export const monetization = new MonetizationManager();
