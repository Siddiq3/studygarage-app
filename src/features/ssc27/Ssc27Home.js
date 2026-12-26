import React from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import useCareerLanguage from "../career/careerI18n";
import { SUBJECTS, isLive, isNew, textFor, titleOf } from "./ssc27Data";
import { openItem, useSsc27Home } from "./ssc27Remote";
import { toLocalDateKey } from "../../utils/dateKey";
import { tameCaps } from "../hubs/LegacyHubLayout";
import { GoalChooser } from "./GoalPicker";
import useSsc27Prefs from "./useSsc27Prefs";

const Chip = ({ s }) => (
  <View className="h-10 w-10 items-center justify-center rounded-[12px]" style={{ backgroundColor: s.color }}>
    <Ionicons name={s.icon} size={20} color="#F4EFE2" />
  </View>
);

// On the AP 10th home, under the 100 Days Plan card: the goal, then every subject one tap away.
export default function Ssc27Home({ navigation }) {
  const { lang } = useCareerLanguage("Andhra Pradesh");
  const t = textFor(lang);
  const name = (s) => (lang === "te" ? s.te : s.en);
  const other = (s) => (lang === "te" ? s.en : s.te); // the name in the other language, smaller
  const open = (s) => navigation.navigate("Ssc27Subject", { subject: s.key });
  const { goal, setGoal } = useSsc27Prefs();

  return (
    <View className="mb-6">
      <Text className="text-[22px] leading-[28px] font-sg-display text-sg-text">{t("hubTitle")}</Text>
      <Text className="mb-3 mt-0.5 text-[14px] leading-[20px] font-sg-medium text-sg-muted">{t("hubSub")}</Text>
      <GoalChooser goal={goal} onChange={setGoal} t={t} />

      {/* Languages in one row of three, the four main subjects two by two: the grouping is real and no
          tile is left alone. Each subject keeps one colour so it is found without reading. */}
      <View className="mt-3 flex-row justify-between">
        {SUBJECTS.filter((s) => s.lang).map((s) => (
          <Pressable
            key={s.key}
            onPress={() => open(s)}
            accessibilityRole="button"
            accessibilityLabel={`${s.en}, ${s.te}`}
            className="mb-2.5 min-h-[104px] w-[31.8%] items-center justify-center rounded-[16px] border border-sg-border bg-sg-surface px-1.5 py-3 active:opacity-80"
          >
            <Chip s={s} />
            <Text className="mt-2 text-[15px] leading-[19px] font-sg-bold text-sg-text" numberOfLines={1}>{name(s)}</Text>
            <Text className="text-[12px] leading-[16px] font-sg-medium text-sg-muted" numberOfLines={1}>{other(s)}</Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row flex-wrap justify-between">
        {SUBJECTS.filter((s) => !s.lang).map((s) => (
          <Pressable
            key={s.key}
            onPress={() => open(s)}
            accessibilityRole="button"
            accessibilityLabel={`${s.en}, ${s.te}`}
            className="mb-2.5 min-h-[72px] w-[48.5%] flex-row items-center rounded-[16px] border border-sg-border bg-sg-surface px-3 py-2.5 active:opacity-80"
          >
            <Chip s={s} />
            <View className="ml-2.5 flex-1">
              <Text className="text-[15px] leading-[19px] font-sg-bold text-sg-text" numberOfLines={2}>{name(s)}</Text>
              <Text className="text-[12px] leading-[16px] font-sg-medium text-sg-muted" numberOfLines={1}>{other(s)}</Text>
            </View>
          </Pressable>
        ))}
      </View>

      {/* The textbooks belong with the subjects (they were a small tile in the papers grid). */}
      <Pressable
        onPress={() => navigation.navigate("Textbook")}
        accessibilityRole="button"
        className="min-h-[72px] flex-row items-center rounded-[16px] border border-sg-border bg-sg-surface px-3 py-3 active:opacity-80"
      >
        <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-[#F2B632]">
          <Ionicons name="library" size={20} color="#14342A" />
        </View>
        <View className="ml-2.5 flex-1">
          <Text className="text-[15px] leading-[19px] font-sg-bold text-sg-text">{t("books")}</Text>
          <Text className="text-[12px] leading-[16px] font-sg-medium text-sg-muted">{t("booksHint")}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#5F6A63" />
      </Pressable>
    </View>
  );
}

// Top of the AP 10th home: whatever Api/ssc27/home.json puts in "spotlight" (FA3 papers and answers when
// the exam is near, a new material). Nothing to show, nothing drawn. { tile: "fa3" } borrows the name and
// screen of that papers-grid tile (it only shows while the tile has a name in Cardapi.json).
export function Ssc27Spotlight({ navigation, tiles = [] }) {
  const { lang } = useCareerLanguage("Andhra Pradesh");
  const t = textFor(lang);
  const home = useSsc27Home();
  const today = toLocalDateKey();
  const tileOf = (item) => tiles.find((b) => b.id === item.tile && b.label);
  const items = (home?.spotlight || []).filter((i) => isLive(i, today) && (!i.tile || tileOf(i)));
  if (!items.length) return null;

  return (
    <View className="mb-6">
      {items.map((item) => {
        const tile = item.tile ? tileOf(item) : null;
        const title = titleOf(item, lang) || tameCaps(tile?.label || "");
        const sub = (lang === "te" && item.teSub) || item.sub;
        return (
          <Pressable
            key={item.tile || item.url || item.route}
            onPress={() => (tile ? tile.onPress() : openItem(navigation, item, { title }))}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${sub || ""}`}
            className="mb-2.5 min-h-[76px] flex-row items-center rounded-[18px] border-2 border-[#F2B632] bg-[#FFF8E6] p-4 active:opacity-85"
          >
            <View className="h-11 w-11 items-center justify-center rounded-full bg-[#F2B632]">
              <Ionicons name={item.icon || "sparkles"} size={21} color="#14342A" />
            </View>
            <View className="ml-3 flex-1">
              <View className="flex-row flex-wrap items-center">
                <Text className="shrink text-[17px] leading-[22px] font-sg-display text-[#14342A]">{title}</Text>
                {isNew(item, today) ? (
                  <View className="ml-2 rounded-full bg-[#14342A] px-2 py-0.5">
                    <Text className="text-[11px] font-sg-bold text-[#F2B632]">{t("new")}</Text>
                  </View>
                ) : null}
              </View>
              {sub ? <Text className="mt-0.5 text-[13px] leading-[18px] font-sg-medium text-[#4A4528]">{sub}</Text> : null}
            </View>
            <Ionicons name="arrow-forward" size={20} color="#14342A" />
          </Pressable>
        );
      })}
    </View>
  );
}
