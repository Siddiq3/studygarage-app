import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { OneSignal } from "react-native-onesignal";
import mobileAds, { MaxAdContentRating } from "react-native-google-mobile-ads";
import AppBootstrap from "./src/app/AppBootstrap";
import AnimatedBrandSplash from "./src/features/splash/AnimatedBrandSplash";
import NotificationPermissionSheet from "./src/components/notifications/NotificationPermissionSheet";
import useNotificationPermissionPrompt from "./src/hooks/useNotificationPermissionPrompt";
// import SoundService from './src/services/sound/SoundService';
import "./global.css";

export default function App() {
  const [showBrandSplash, setShowBrandSplash] = useState(true);
  const [notificationSheetVisible, setNotificationSheetVisible] =
    useState(false);
  const notificationActionTimerRef = useRef(null);
  const {
    isReady: notificationPromptReady,
    shouldShow: shouldShowNotificationPrompt,
    requestPermission: requestNotificationPermission,
    dismissForNow: dismissNotificationForNow,
  } = useNotificationPermissionPrompt();

  useEffect(() => {
    // Sound effects are temporarily disabled.
    // SoundService.preload().catch(() => {});
    // if (__DEV__) {
    //   SoundService.selfTest().catch(() => {});
    // }

    // OneSignal Initialization
    OneSignal.initialize("a03d2003-281c-41cd-875c-2cb5d8cd3907");
    // In-app messages would otherwise cover the splash animation on launch.
    OneSignal.InAppMessages.setPaused(true);

    // AdMob, with AppLovin as a mediation source set up in the AdMob dashboard.
    // G rating: students as young as class 6 use the app.
    mobileAds()
      .setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G })
      .then(() => mobileAds().initialize())
      .catch((error) => console.log("❌ AdMob initialization error:", error));
  }, []);

  useEffect(() => {
    if (!showBrandSplash) {
      OneSignal.InAppMessages.setPaused(false);
    }
  }, [showBrandSplash]);

  useEffect(() => {
    if (showBrandSplash || !notificationPromptReady) {
      return;
    }

    if (shouldShowNotificationPrompt) {
      const timer = setTimeout(() => {
        setNotificationSheetVisible(true);
      }, 90);
      return () => clearTimeout(timer);
    }

    setNotificationSheetVisible(false);
    return undefined;
  }, [notificationPromptReady, shouldShowNotificationPrompt, showBrandSplash]);

  useEffect(() => {
    return () => {
      if (notificationActionTimerRef.current) {
        clearTimeout(notificationActionTimerRef.current);
      }
    };
  }, []);

  const queueNotificationAction = useCallback((fn) => {
    if (notificationActionTimerRef.current) {
      clearTimeout(notificationActionTimerRef.current);
    }
    notificationActionTimerRef.current = setTimeout(() => {
      fn().catch(() => {});
    }, 360);
  }, []);

  const handleAllowNotifications = useCallback(() => {
    setNotificationSheetVisible(false);
    queueNotificationAction(requestNotificationPermission);
  }, [queueNotificationAction, requestNotificationPermission]);

  const handleNotNowNotifications = useCallback(() => {
    setNotificationSheetVisible(false);
    queueNotificationAction(dismissNotificationForNow);
  }, [dismissNotificationForNow, queueNotificationAction]);

  return (
    <View style={styles.container}>
      <StatusBar style={showBrandSplash ? "light" : "dark"} />
      {showBrandSplash ? (
        <AnimatedBrandSplash onFinish={() => setShowBrandSplash(false)} />
      ) : (
        <AppBootstrap />
      )}

      <NotificationPermissionSheet
        visible={!showBrandSplash && notificationSheetVisible}
        onAllow={handleAllowNotifications}
        onNotNow={handleNotNowNotifications}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F1E7",
  },
});
