import { useCallback, useEffect, useRef } from "react";
import { AdEventType, InterstitialAd } from "react-native-google-mobile-ads";
import { AD_UNITS } from "./src/services/ads/adUnits";

const MAX_RETRIES = 6;

// AdMob policy: no interstitial on app open or after every tap. One shared rule for every screen:
// none in the first minute after launch, then at most one every 3 minutes.
const APP_STARTED_AT = Date.now();
const FIRST_AD_AFTER_MS = 60 * 1000;
const MIN_GAP_MS = 3 * 60 * 1000;
let lastShownAt = 0;
export const interstitialAllowed = (now = Date.now()) =>
  now - APP_STARTED_AT >= FIRST_AD_AFTER_MS && now - lastShownAt >= MIN_GAP_MS;

// Same interface as before: showAd() and showAdAndWaitForClose() resolve false when no ad is ready.
const useInterstitialAd = () => {
  const adRef = useRef(AD_UNITS.interstitial ? InterstitialAd.createForAdRequest(AD_UNITS.interstitial) : null);
  const retries = useRef(0);
  const retryTimer = useRef(null);
  const closeWaiters = useRef([]);

  const settle = useCallback((closed) => {
    const waiters = closeWaiters.current;
    closeWaiters.current = [];
    waiters.forEach((resolve) => resolve(closed));
  }, []);

  useEffect(() => {
    const ad = adRef.current;
    if (!ad) return undefined;
    const unsubscribe = [
      ad.addAdEventListener(AdEventType.LOADED, () => {
        retries.current = 0;
      }),
      ad.addAdEventListener(AdEventType.ERROR, (error) => {
        console.log("Interstitial failed:", error);
        settle(false);
        if (retries.current >= MAX_RETRIES) return;
        retries.current += 1;
        retryTimer.current = setTimeout(() => ad.load(), 2 ** retries.current * 1000);
      }),
      ad.addAdEventListener(AdEventType.CLOSED, () => {
        settle(true);
        ad.load();
      }),
    ];
    ad.load();
    return () => {
      clearTimeout(retryTimer.current);
      unsubscribe.forEach((off) => off());
      settle(false);
    };
  }, [settle]);

  const showAdAndWaitForClose = useCallback(async () => {
    const ad = adRef.current;
    if (!interstitialAllowed()) return false;
    if (!ad?.loaded) {
      ad?.load();
      return false;
    }
    const closed = new Promise((resolve) => closeWaiters.current.push(resolve));
    try {
      lastShownAt = Date.now();
      await ad.show();
    } catch (error) {
      console.log("Interstitial show failed:", error);
      settle(false);
    }
    return closed;
  }, [settle]);

  const showAd = useCallback(async () => {
    const ad = adRef.current;
    if (!interstitialAllowed()) return false;
    if (!ad?.loaded) {
      ad?.load();
      return false;
    }
    try {
      lastShownAt = Date.now();
      await ad.show();
      return true;
    } catch (error) {
      console.log("Interstitial show failed:", error);
      return false;
    }
  }, []);

  return { showAd, showAdAndWaitForClose };
};

export default useInterstitialAd;
