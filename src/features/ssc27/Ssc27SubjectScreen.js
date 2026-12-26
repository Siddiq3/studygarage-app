import React, { useMemo } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenLayoutContainer from "../../design-system/components/ScreenLayoutContainer";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import ShimmerSkeleton from "../../components/ui/ShimmerSkeleton";
import ModernContentWebView from "../../../components/ModernContentWebView";
import useInterstitialAd from "../../../InterstitialAdComponent";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage } from "../career/careerUi";
import { LanguageSwitch } from "../career/LanguageSwitch";
import { API, SUBJECTS, groupList, isLive, isNew, sectionsOf, shortTitle, textFor, titleOf } from "./ssc27Data";
import { openItem, useJsonList } from "./ssc27Remote";
import { toLocalDateKey } from "../../utils/dateKey";
import { GoalChooser } from "./GoalPicker";
import useSsc27Prefs from "./useSsc27Prefs";

const START_LINE = { pass: "startPass", good: "startGood", top: "startTop" };
const ICON = { main: "document-text", rev: "flash", cd: "checkmark-done", rs: "star-half", ab: "star", official: "ribbon", more: "folder-open" };

// Our five PDFs get the names printed on their covers and a who-it-is-for line; anything else (Telugu
// lesson summaries, papers) keeps its own title.
const named = (item) => ["main", "cd", "rs", "ab"].includes(item.kind) || (item.kind === "rev" && /Quick-Revision/.test(item.url));
const labelOf = (item, t) => item.label || (named(item) ? t(item.kind) : shortTitle(item.title));
const hintOf = (item, t) => (named(item) ? t(`${item.kind}Hint`) : null);

// A numbered step: the sequence is the information ("Rising Star first, then Shining Star"), so the first
// step is filled marigold and the next one only outlined.
function StepCard({ item, n, first, t, onOpen }) {
  const hint = hintOf(item, t);
  return (
    <Pressable
      onPress={() => onOpen(item)}
      accessibilityRole="button"
      accessibilityLabel={`${n}. ${labelOf(item, t)}. ${hint || ""}`}
      className={`mb-2.5 min-h-[80px] flex-row items-center rounded-[18px] p-4 active:opacity-85 ${first ? "bg-[#F2B632]" : "border-2 border-[#F2B632] bg-[#FFF8E6]"}`}
    >
      <View className={`h-10 w-10 items-center justify-center rounded-full ${first ? "bg-[#14342A]" : "bg-[#F2B632]"}`}>
        <Text className={`text-[18px] font-sg-display ${first ? "text-[#F2B632]" : "text-[#14342A]"}`}>{n}</Text>
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-[17px] leading-[22px] font-sg-display text-[#14342A]">{labelOf(item, t)}</Text>
        {hint ? <Text className="mt-0.5 text-[13px] leading-[18px] font-sg-medium text-[#4A4528]">{hint}</Text> : null}
      </View>
      <Ionicons name="arrow-forward" size={20} color="#14342A" />
    </Pressable>
  );
}

// Items written into a list later (sections, FA papers) keep their full title, in the student's language.
const authored = (items, lang) => items.map((item) => ({ ...item, label: titleOf(item, lang) }));

function NewPill({ t }) {
  return (
    <View className="ml-2 rounded-full bg-[#F2B632] px-2 py-0.5">
      <Text className="text-[11px] font-sg-bold text-[#14342A]">{t("new")}</Text>
    </View>
  );
}

function Rows({ items, t, onOpen, today }) {
  return (
    <View className="mb-5 overflow-hidden rounded-[18px] border border-sg-border bg-sg-surface">
      {items.map((item, i) => {
        const hint = hintOf(item, t);
        return (
          <Pressable
            key={item.url || item.route}
            onPress={() => onOpen(item)}
            accessibilityRole="button"
            className={`min-h-[64px] flex-row items-center px-4 py-3 active:bg-sg-bg2 ${i === items.length - 1 ? "" : "border-b border-sg-border"}`}
          >
            <View className="mr-3 h-10 w-10 items-center justify-center rounded-[12px] bg-sg-primarySoft">
              <Ionicons name={item.icon || ICON[item.kind] || "document-text"} size={19} color="#17694F" />
            </View>
            <View className="flex-1">
              <View className="flex-row flex-wrap items-center">
                <Text className="shrink text-[15px] leading-[21px] font-sg-semibold text-sg-text">{labelOf(item, t)}</Text>
                {today && isNew(item, today) ? <NewPill t={t} /> : null}
              </View>
              {hint ? <Text className="text-[13px] leading-[18px] font-sg-medium text-sg-muted">{hint}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" size={18} color="#5F6A63" />
          </Pressable>
        );
      })}
    </View>
  );
}

function LoadState({ state, t }) {
  if (state.loading) return [0, 1, 2, 3].map((i) => <ShimmerSkeleton key={i} height={72} borderRadius={18} style={{ marginBottom: 10 }} />);
  return (
    <View className="items-center rounded-[18px] border border-sg-border bg-white p-5">
      <Ionicons name={state.failed ? "cloud-offline" : "time-outline"} size={28} color="#5F6A63" />
      <Text className="mt-2 text-center text-[15px] leading-[21px] font-sg-semibold text-sg-text">{t(state.failed ? "error" : "empty")}</Text>
      {state.failed ? (
        <Pressable onPress={state.reload} accessibilityRole="button" className="mt-3 min-h-[44px] justify-center rounded-[12px] bg-[#17694F] px-5">
          <Text className="text-[15px] font-sg-bold text-white">{t("retry")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const Heading = ({ children, right }) => (
  <View className="mb-2.5 mt-1 flex-row items-center justify-between">
    <Text className="flex-1 text-[18px] font-sg-display text-sg-text">{children}</Text>
    {right}
  </View>
);

// One subject of AP SSC 2027. Order follows the student's question "what do I open?": the goal's steps,
// then the subject's other PDFs, then official papers (with the medium switch, the only thing it changes)
// and the rest of the old list. Reads the same Api lists as the old IMP QUES screens.
export default function Ssc27SubjectScreen({ navigation, route }) {
  const subject = SUBJECTS.find((s) => s.key === route?.params?.subject) || SUBJECTS[0];
  const { lang, setLanguage } = useCareerLanguage("Andhra Pradesh");
  const t = textFor(lang);
  const { goal, setGoal, medium, setMedium } = useSsc27Prefs();
  const { showAd } = useInterstitialAd();
  const list = subject.lists[medium] || subject.lists.em;
  const state = useJsonList(`${API}/${list}.json`);
  const today = toLocalDateKey();

  const groups = useMemo(() => groupList(state.items, goal, today), [state.items, goal, today]);
  const open = (item) => openItem(navigation, item, { showAd });

  const mediumSwitch = subject.lists.tm ? (
    <View className="flex-row rounded-full border border-sg-border bg-white p-0.5" accessibilityRole="radiogroup" accessibilityLabel={t("medium")}>
      {["em", "tm"].map((m) => (
        <Pressable
          key={m}
          onPress={() => setMedium(m)}
          accessibilityRole="radio"
          accessibilityState={{ selected: medium === m }}
          className={`min-h-[36px] justify-center rounded-full px-3 ${medium === m ? "bg-[#17694F]" : ""}`}
        >
          <Text className={`text-[13px] font-sg-bold ${medium === m ? "text-white" : "text-sg-muted"}`}>{m === "em" ? "EM" : "TM"}</Text>
        </Pressable>
      ))}
    </View>
  ) : null;

  return (
    // The banner sits fixed under the list, never over it (AdMob accidental-click policy).
    <CareerPage contentClassName="px-4 pb-6">
      <ScreenHeader
        title={lang === "te" ? subject.te : subject.en}
        subtitle={t("subjectSub")}
        icon={subject.icon}
        right={<LanguageSwitch lang={lang === "te" ? "te" : "en"} onChange={setLanguage} dark />}
      />

      <View className="mb-5">
        <GoalChooser goal={goal} onChange={setGoal} t={t} />
      </View>

      {state.loading || state.failed ? (
        <LoadState state={state} t={t} />
      ) : (
        <>
          {groups.sections.map((sec) => (
            <View key={sec.name}>
              <Heading>{sec.name}</Heading>
              <Rows items={authored(sec.items, lang)} t={t} onOpen={open} today={today} />
            </View>
          ))}

          {goal && groups.start.length ? (
            <View className="mb-4">
              <Heading>{t("startHere")}</Heading>
              <Text className="-mt-1 mb-3 text-[14px] leading-[20px] font-sg-medium text-sg-muted">{t(START_LINE[goal])}</Text>
              {groups.start.map((item, i) => (
                <StepCard key={item.url} item={item} n={i + 1} first={i === 0} t={t} onOpen={open} />
              ))}
            </View>
          ) : null}

          {groups.ours.length ? (
            <>
              <Heading>{goal ? t("ours") : t("startHere")}</Heading>
              <Rows items={groups.ours} t={t} onOpen={open} />
            </>
          ) : null}

          {groups.official.length ? (
            <>
              <Heading right={mediumSwitch}>{t("official")}</Heading>
              <Rows items={groups.official} t={t} onOpen={open} />
            </>
          ) : null}

          {groups.more.length ? (
            <>
              <Heading>{t("more")}</Heading>
              <Rows items={groups.more} t={t} onOpen={open} today={today} />
            </>
          ) : null}
        </>
      )}
    </CareerPage>
  );
}

// Any remote list a spotlight card or tile points at (FA3 papers, a new set of materials): its sections
// in order, each item under its own title.
export function Ssc27ListScreen({ navigation, route }) {
  const { lang } = useCareerLanguage("Andhra Pradesh");
  const t = textFor(lang);
  const { showAd } = useInterstitialAd();
  const state = useJsonList(route?.params?.url);
  const today = toLocalDateKey();
  const live = state.items.filter((i) => isLive(i, today));
  const open = (item) => openItem(navigation, item, { showAd });

  return (
    <ScreenLayoutContainer variant="home" contentClassName="px-4" scroll>
      <ScreenHeader title={route?.params?.title || ""} />
      {state.loading || state.failed || !live.length ? (
        <LoadState state={state} t={t} />
      ) : (
        sectionsOf(live).map((sec) => (
          <View key={sec.name || "-"}>
            {sec.name ? <Heading>{sec.name}</Heading> : null}
            <Rows items={authored(sec.items, lang)} t={t} onOpen={open} today={today} />
          </View>
        ))
      )}
    </ScreenLayoutContainer>
  );
}

// The PDF reader for this hub (its own screen name, so reads are counted for SSC 2027).
export function Ssc27PdfScreen({ route }) {
  return <ModernContentWebView route={route} routeParamKey="url" screenName="ssc27_pdf" />;
}
