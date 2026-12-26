import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import Animated from 'react-native-reanimated';
import SGEmptyState from '../../design-system/components/SGEmptyState';
import SGSectionHeader from '../../design-system/components/SGSectionHeader';
import ShimmerSkeleton from '../../components/ui/ShimmerSkeleton';
import { iconForLabel } from '../../design-system/components/moduleIcons';

const TILE_COLORS = ['#17694F', '#8C2F4B', '#2B6A8F', '#14342A', '#C4481A'];

// Remote labels often arrive in capitals ("ALL SUBJECTS IMP QUESTIONS"): shouting words are set in title
// case, exam codes stay as they are.
const KEEP_CAPS = new Set(['IMP', 'SSC', 'BSE', 'AP', 'TS', 'MCQ', 'PDF', 'CBSE', 'NCERT', 'EAMCET', 'POLYCET']);
export const tameCaps = (label) =>
  String(label).replace(/\b[A-Z]{3,}\b/g, (w) => (KEEP_CAPS.has(w) ? w : w[0] + w.slice(1).toLowerCase()));

function ModuleTile({ label, index, onPress }) {
  return (
    <Pressable
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      accessibilityRole="button"
      android_ripple={{ color: 'rgba(29,42,36,0.06)' }}
      className="min-h-[68px] flex-row items-center rounded-[14px] border border-sg-border bg-sg-surface px-2.5 py-2.5 active:bg-sg-bg2"
    >
      <View className="mr-2.5 h-9 w-9 items-center justify-center rounded-[10px]" style={{ backgroundColor: TILE_COLORS[index % TILE_COLORS.length] }}>
        <Ionicons name={iconForLabel(label)} size={18} color="#F4EFE2" />
      </View>
      <Text numberOfLines={4} className="flex-1 text-[14px] leading-[18px] font-sg-semibold text-sg-text">
        {tameCaps(label)}
      </Text>
    </Pressable>
  );
}

export default function LegacyHubLayout({ title, subtitle, buttons, isLoading }) {
  // Labels come from a remote file: until they arrive there is nothing meaningful to show.
  const namedButtons = (buttons || []).filter((button) => button?.label);

  if (isLoading || (buttons?.length && !namedButtons.length)) {
    return (
      <View className="w-full">
        <View className="mb-3 w-1/2">
          <ShimmerSkeleton height={24} borderRadius={8} />
        </View>
        <View className="flex-row flex-wrap justify-between">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <View key={`legacy-loading-${idx}`} className="mb-2.5 w-[48.5%]">
              <ShimmerSkeleton height={68} borderRadius={14} />
            </View>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View className="w-full">
      <SGSectionHeader title={title} subtitle={subtitle} className="mb-3" />
      {namedButtons.length ? (
        <View className="flex-row flex-wrap justify-between">
          {namedButtons.map((button, index) => (
            <Animated.View
              key={button.id || `${button.label}-${index}`}
              className="mb-2.5 w-[48.5%]"
            >
              <ModuleTile label={button.label} index={index} onPress={button.onPress} />
            </Animated.View>
          ))}
        </View>
      ) : (
        <SGEmptyState title="No modules available" subtitle="Try again in a while." />
      )}
    </View>
  );
}
