import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BannerAdComponent from "../../../BannerAd";
import useInterstitialAd from "../../../InterstitialAdComponent";
import ScreenLayoutContainer from "../../design-system/components/ScreenLayoutContainer";
import SGSelect from "../../design-system/components/SGSelect";
import { CAREER_LANGUAGES } from "./careerI18n";

const AD_GAP_MS = 60000;
let lastAdAt = 0;

// Students open several pages while comparing, so an ad on every tap would interrupt them.
export function useCareerInterstitial() {
  const { showAd } = useInterstitialAd();
  return useCallback(() => {
    const now = Date.now();
    if (now - lastAdAt < AD_GAP_MS) return;
    lastAdAt = now;
    // No ad was ready: let the next navigation try again instead of waiting out the gap.
    showAd().then((shown) => {
      if (!shown) lastAdAt = 0;
    });
  }, [showAd]);
}

// While a page has more below, the list fades out at its bottom edge and a bouncing chevron sits
// above the banner, so a list that happens to end on a card edge does not look finished. Tapping the
// chevron scrolls on; both go away at the end.
function MoreBelow({ bg, onPress }) {
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bounce]);
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" }}>
      <LinearGradient pointerEvents="none" colors={[`${bg}00`, bg]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 64 }} />
      <Animated.View style={{ marginBottom: 8, transform: [{ translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, 4] }) }] }}>
        <Pressable
          onPress={onPress}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Scroll down for more"
          className="h-10 w-10 items-center justify-center rounded-full bg-[#F2B632]"
          style={{ elevation: 3 }}
        >
          <Ionicons name="chevron-down" size={22} color="#14342A" />
        </Pressable>
      </Animated.View>
    </View>
  );
}

// Every career page: scrolling content with the banner fixed below it.
export function CareerPage({ variant = "home", contentClassName = "px-4 pb-6", children }) {
  const insets = useSafeAreaInsets();
  const isBoard = variant === "board";
  const bg = isBoard ? "#14342A" : "#F6F1E7";
  const scrollRef = useRef(null);
  const size = useRef({ view: 0, content: 0, y: 0 });
  const [more, setMore] = useState(false);
  const check = () => {
    const { view, content, y } = size.current;
    setMore(view > 0 && content - view - y > 40);
  };

  return (
    <View className="flex-1" style={{ backgroundColor: bg }}>
      <View className="flex-1">
        <ScreenLayoutContainer
          variant={variant}
          contentClassName={contentClassName}
          scroll
          scrollViewProps={{
            ref: scrollRef,
            scrollEventThrottle: 32,
            onLayout: (e) => {
              size.current.view = e.nativeEvent.layout.height;
              check();
            },
            onContentSizeChange: (_w, h) => {
              size.current.content = h;
              check();
            },
            onScroll: (e) => {
              size.current.y = e.nativeEvent.contentOffset.y;
              check();
            },
          }}
        >
          {children}
        </ScreenLayoutContainer>
        {more ? (
          <MoreBelow
            bg={bg}
            onPress={() => scrollRef.current?.scrollTo({ y: size.current.y + size.current.view * 0.7, animated: true })}
          />
        ) : null}
      </View>
      <View
        className={`items-center border-t pt-1.5 ${isBoard ? "border-[#F4EFE2]/16" : "border-sg-border"}`}
        style={{ paddingBottom: Math.max(insets.bottom, 6) }}
      >
        <BannerAdComponent />
      </View>
    </View>
  );
}

export function GoodToKnow({ title, text }) {
  return (
    <View className="mb-3 flex-row rounded-[16px] bg-sg-marigoldSoft p-4">
      <Ionicons name="bulb" size={20} color="#9A6400" />
      <View className="ml-2.5 flex-1">
        <Text className="text-[15px] font-sg-bold text-sg-text">{title}</Text>
        <Text className="mt-1 text-[14px] leading-[21px] font-sg-medium text-sg-text">{text}</Text>
      </View>
    </View>
  );
}

// Set once, so it stays a small dropdown in the header instead of pushing the content down.
export function LanguageBar({ lang, onChange }) {
  const options = CAREER_LANGUAGES.map((item) => ({ value: item.key, label: item.label }));
  return <SGSelect compact icon="language" sheetTitle="Language / భాష / ಭಾಷೆ / மொழி / भाषा" value={lang} options={options} onChange={onChange} />;
}
