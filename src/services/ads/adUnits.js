import { TestIds } from "react-native-google-mobile-ads";

// AdMob ad unit IDs (StudyGarage-Learn&Earn). AppLovin is a mediation source set up in the AdMob
// dashboard, so the app only talks to AdMob. Dev builds always use Google's test ads, so tapping
// ads while testing never counts against the account.
// The AdMob App ID lives in app.json under "react-native-google-mobile-ads".
const unit = (liveId, testId) => (__DEV__ ? testId : liveId);

export const AD_UNITS = {
  banner: unit("ca-app-pub-2818388282601075/9567138799", TestIds.BANNER),
  mrec: unit("ca-app-pub-2818388282601075/4159286483", TestIds.BANNER),
  interstitial: unit("ca-app-pub-2818388282601075/3011011294", TestIds.INTERSTITIAL),
  // Off on purpose: rewarded ads gave coins, and coins can be redeemed for UPI money and vouchers.
  // AdMob never allows rewards that turn into cash or gift cards. Re-enable only for in-app-only rewards.
  rewarded: "",
};
