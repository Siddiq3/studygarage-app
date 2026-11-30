import { useCallback, useEffect, useRef, useState } from "react";
import { AdEventType, RewardedAd, RewardedAdEventType } from "react-native-google-mobile-ads";
import { AD_UNITS } from "./adUnits";

type RewardedShowResult = {
  shown: boolean;
  rewarded: boolean;
  reason?: string;
};

type RewardedWaiter = (result: RewardedShowResult) => void;

const errorText = (error: any, fallback: string) => error?.message || fallback;

export function useRewardedAdsService() {
  const adRef = useRef<RewardedAd | null>(
    AD_UNITS.rewarded ? RewardedAd.createForAdRequest(AD_UNITS.rewarded) : null
  );
  const rewardedRef = useRef(false);
  const showingRef = useRef(false);
  const waitersRef = useRef<RewardedWaiter[]>([]);

  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isShowing, setIsShowing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const resolveWaiters = useCallback((result: RewardedShowResult) => {
    const queue = waitersRef.current;
    waitersRef.current = [];
    queue.forEach((resolve) => resolve(result));
  }, []);

  const preload = useCallback(async () => {
    const ad = adRef.current;
    if (!ad) {
      setLastError("Rewarded ad unit is missing.");
      return false;
    }
    if (ad.loaded || showingRef.current) return ad.loaded;
    setIsLoading(true);
    ad.load();
    return true;
  }, []);

  useEffect(() => {
    const ad = adRef.current;
    if (!ad) return undefined;
    const offs = [
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
        setIsLoaded(true);
        setIsLoading(false);
        setLastError(null);
      }),
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        rewardedRef.current = true;
      }),
      ad.addAdEventListener(AdEventType.ERROR, (error) => {
        setIsLoaded(false);
        setIsLoading(false);
        setLastError(errorText(error, "Rewarded ad failed."));
        if (showingRef.current) {
          showingRef.current = false;
          setIsShowing(false);
          resolveWaiters({ shown: false, rewarded: false, reason: "display_failed" });
        }
      }),
      // Some mediation adapters send "closed" just before "reward earned", so wait a moment.
      ad.addAdEventListener(AdEventType.CLOSED, () => setTimeout(() => {
        const rewarded = rewardedRef.current;
        rewardedRef.current = false;
        showingRef.current = false;
        setIsShowing(false);
        setIsLoaded(false);
        resolveWaiters({ shown: true, rewarded, reason: rewarded ? undefined : "closed_without_reward" });
        preload().catch(() => {});
      }, 250)),
    ];
    preload().catch(() => {});
    return () => {
      offs.forEach((off) => off());
      showingRef.current = false;
      resolveWaiters({ shown: false, rewarded: false, reason: "cleanup" });
    };
  }, [preload, resolveWaiters]);

  const showAndWaitForReward = useCallback(async (): Promise<RewardedShowResult> => {
    const ad = adRef.current;
    if (!ad) return { shown: false, rewarded: false, reason: "missing_ad_unit" };
    if (showingRef.current) return { shown: false, rewarded: false, reason: "already_showing" };
    if (!ad.loaded) {
      await preload();
      return { shown: false, rewarded: false, reason: "not_ready" };
    }

    rewardedRef.current = false;
    showingRef.current = true;
    setIsShowing(true);
    const result = new Promise<RewardedShowResult>((resolve) => waitersRef.current.push(resolve));
    try {
      await ad.show();
    } catch (error) {
      showingRef.current = false;
      setIsShowing(false);
      setIsLoaded(false);
      setLastError(errorText(error, "Rewarded ad show failed."));
      resolveWaiters({ shown: false, rewarded: false, reason: "show_exception" });
      preload().catch(() => {});
    }
    return result;
  }, [preload, resolveWaiters]);

  return {
    isAvailable: Boolean(adRef.current),
    isLoaded,
    isLoading,
    isShowing,
    lastError,
    preload,
    showAndWaitForReward,
  };
}

export default useRewardedAdsService;
