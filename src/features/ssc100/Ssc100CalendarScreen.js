import React, { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import { CareerPage } from "../career/careerUi";
import useCareerLanguage from "../career/careerI18n";
import { toLocalDateKey } from "../../utils/dateKey";
import { dayNumberOf, formatDate, isTaskDay, translator } from "./ssc100Plan";
import { storeFor } from "./ssc100Store";

// Study days stay plain so the special days stand out.
const COLORS = { fa3: "#8C2F4B", selfStudy: "#2B6A8F", preFinal: "#C4551A", grandTest: "#9A6400", holiday: "#B5C6BB" };
const WEEK = { en: ["S", "M", "T", "W", "T", "F", "S"], te: ["ఆ", "సో", "మం", "బు", "గు", "శు", "శ"] };
const MONTHS = { en: ["December 2026", "January 2027", "February 2027", "March 2027"], te: ["డిసెంబర్ 2026", "జనవరి 2027", "ఫిబ్రవరి 2027", "మార్చి 2027"] };

// All plan days as month grids. Every day opens, past days included.
export default function Ssc100CalendarScreen({ navigation, route }) {
  const kind = route?.params?.kind || "ssc100";
  const { lang: appLang } = useCareerLanguage("Andhra Pradesh");
  const lang = appLang === "te" ? "te" : "en";
  const [data, setData] = useState(null);
  const t = translator(lang, data?.plan?.text);
  const today = toLocalDateKey();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const { loadPlan, loadLevel, loadProgress } = storeFor(kind);
      Promise.all([loadPlan(), loadLevel(), loadProgress()])
        .then(([plan, level, progress]) => active && setData({ plan, level, progress }))
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [kind])
  );

  // Days grouped by month, each month padded to start on its weekday.
  const months = useMemo(() => {
    if (!data) return [];
    const groups = new Map();
    for (const day of data.plan.days) {
      const key = day.date.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(day);
    }
    return [...groups.values()].map((days) => {
      const first = new Date(`${days[0].date}T12:00:00`);
      return [...Array(first.getDay()).fill(null), ...days];
    });
  }, [data]);

  return (
    <CareerPage>
      <ScreenHeader tone="board" icon="calendar" title={t("calendar")} eyebrow={t("cardTitle")} />
      <View className="mb-4 flex-row flex-wrap">
        {["fa3", "selfStudy", "preFinal", "grandTest", "holiday"].filter((type) => data?.plan.days.some((d) => d.type === type)).map((type) => (
          <View key={type} className="mb-1.5 mr-3 flex-row items-center">
            <View className="mr-1.5 h-3.5 w-3.5 rounded-[4px]" style={{ backgroundColor: COLORS[type] }} />
            <Text className="text-[13px] font-sg-semibold text-sg-text">{t(type)}</Text>
          </View>
        ))}
      </View>

      {months.map((cells, m) => (
        <View key={m} className="mb-5">
          <Text className="mb-2 text-[17px] font-sg-display text-sg-text">{MONTHS[lang][m]}</Text>
          <View className="flex-row">
            {WEEK[lang].map((name, i) => (
              <Text key={i} className="w-[14.28%] text-center text-[12px] font-sg-bold text-sg-muted">
                {name}
              </Text>
            ))}
          </View>
          <View className="mt-1 flex-row flex-wrap">
            {cells.map((day, i) => {
              if (!day) return <View key={`pad${i}`} className="w-[14.28%]" />;
              const color = COLORS[day.type];
              const done = data.progress[day.date]?.done;
              const isToday = day.date === today;
              const task = data.level && isTaskDay(day, data.level);
              return (
                <View key={day.date} className="w-[14.28%] p-0.5">
                  <Pressable
                    onPress={() => navigation.push("Ssc100DayScreen", { date: day.date, kind })}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatDate(day.date, lang)}, ${t(day.type)}${done ? ", ✓" : ""}`}
                    className={`h-12 items-center justify-center rounded-[10px] ${isToday ? "border-2 border-[#14342A]" : ""}`}
                    style={{ backgroundColor: color || (task ? "#FFFCF5" : "#F1EBDD") }}
                  >
                    <Text className="text-[15px] font-sg-bold" style={{ color: color && day.type !== "holiday" ? "#F4EFE2" : "#1D2A24" }}>
                      {Number(day.date.slice(8))}
                    </Text>
                    <Text className="text-[10px] font-sg-bold" style={{ color: color && day.type !== "holiday" ? "#F4EFE2" : "#5F6A63" }}>
                      {done ? "✓" : `D${dayNumberOf(data.plan, day.date)}`}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ))}

      <Text className="mt-2 text-center text-[12px] leading-[17px] font-sg-medium text-sg-muted">{t("footer")}</Text>
    </CareerPage>
  );
}
