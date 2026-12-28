import React, { useEffect, useRef } from "react";
import { Animated, Easing, Modal, Pressable, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

// Challenge badges: worked out on the phone from the results (challengeLogic.badgesFor). Only which ones the
// student has already been shown is saved, so a new one is celebrated once.
const seenKey = (id) => `sg_challenge_badges_seen:${id}`;

export const loadSeenBadges = (id) =>
  AsyncStorage.getItem(seenKey(id))
    .then((raw) => (raw ? JSON.parse(raw) : []))
    .catch(() => []);

export const markBadgesSeen = async (id, ids) => {
  const seen = await loadSeenBadges(id);
  await AsyncStorage.setItem(seenKey(id), JSON.stringify([...new Set([...seen, ...ids])])).catch(() => {});
};

export function BadgeGrid({ badges }) {
  const earned = badges.filter((b) => b.earned).length;
  return (
    <View className="mb-5 rounded-[18px] border border-sg-border bg-sg-surface p-4">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[18px] font-sg-display text-sg-text">Badges</Text>
        <Text className="text-[14px] font-sg-bold text-sg-muted">
          {earned}/{badges.length}
        </Text>
      </View>
      <View className="mt-3 flex-row flex-wrap gap-2.5">
        {badges.map((b) => (
          <View
            key={b.id}
            accessibilityLabel={`${b.title}. ${b.earned ? "Earned" : b.detail}`}
            className={`w-[30%] grow items-center rounded-[14px] px-2 py-3 ${b.earned ? "bg-[#14342A]" : "border border-dashed border-sg-border"}`}
          >
            <Text className="text-[28px]" style={{ opacity: b.earned ? 1 : 0.3 }}>
              {b.emoji}
            </Text>
            <Text
              className={`mt-1 text-center text-[13px] leading-[17px] font-sg-bold ${b.earned ? "text-[#F2B632]" : "text-sg-muted"}`}
            >
              {b.title}
            </Text>
            {!b.earned ? <Text className="mt-0.5 text-center text-[11px] leading-[14px] font-sg-medium text-sg-muted">{b.detail}</Text> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const SPARKS = ["✨", "🎉", "⭐", "🎊", "✨", "⭐"];

// A short celebration for badges just earned. Tap anywhere to close.
export function BadgeCelebration({ badges, onClose }) {
  const pop = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const visible = badges.length > 0;

  useEffect(() => {
    if (!visible) return;
    pop.setValue(0);
    burst.setValue(0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }),
      Animated.timing(burst, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [burst, pop, visible]);

  if (!visible) return null;
  const main = badges[0];
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" className="flex-1 items-center justify-center bg-black/60 px-8">
        <View className="w-full items-center rounded-[24px] bg-[#14342A] px-6 pb-6 pt-8">
          <View className="h-[120px] w-[120px] items-center justify-center">
            {SPARKS.map((spark, i) => {
              const angle = (i / SPARKS.length) * 2 * Math.PI;
              return (
                <Animated.Text
                  key={i}
                  style={{
                    position: "absolute",
                    fontSize: 22,
                    opacity: burst.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
                    transform: [
                      { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * 90] }) },
                      { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * 90] }) },
                    ],
                  }}
                >
                  {spark}
                </Animated.Text>
              );
            })}
            <Animated.Text
              style={{
                fontSize: 72,
                lineHeight: 86,
                transform: [
                  { scale: pop },
                  { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ["-30deg", "0deg"] }) },
                ],
              }}
            >
              {main.emoji}
            </Animated.Text>
          </View>
          <Text className="mt-2 text-[13px] font-sg-bold uppercase tracking-[1px] text-[#F2B632]">New badge!</Text>
          <Text className="mt-1 text-center text-[26px] leading-[32px] font-sg-display text-[#F4EFE2]">{main.title}</Text>
          {badges.length > 1 ? (
            <Text className="mt-1 text-center text-[15px] font-sg-semibold text-[#B5C6BB]">
              and {badges.slice(1).map((b) => `${b.emoji} ${b.title}`).join(", ")}
            </Text>
          ) : null}
          <View className="mt-5 min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[#F2B632]">
            <Text className="text-[16px] font-sg-bold text-[#14342A]">Awesome!</Text>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}
