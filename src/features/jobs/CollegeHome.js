import React from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import useCareerLanguage from "../career/careerI18n";
import { LanguageBar, useCareerInterstitial } from "../career/careerUi";
import { checkJob, STATUS } from "./eligibility";
import { jobsForState } from "./jobsCatalog";
import { goalProgress, isProfileOutdated, JOB_EXAMS, PRACTICE_ENABLED } from "./jobsData";
import { countdownText, FollowedCountdowns, UpcomingDates } from "./ExamCountdown";
import { daysUntil, formatDate, nextEvent } from "./jobDates";
import { GoalCard } from "./JobsHomeScreen";
import { HallTicket, MainButton, SectionTitle, Sheet, SheetRow } from "./jobsUi";
import useDayPlans, { findDayPlans } from "./dayPlan";
import usePrepPlans, { findPrepPlan } from "./prepStart";
import { openJob, useTargetJob } from "./TargetJob";
import { TechJobRow, useOpenTechJobs } from "./TechJobsList";
import { localDay } from "./techJobs";
import useJobStore from "./useJobStore";

// Course, then target job, then preparing: shown until the student has a target.
function Steps({ done, t }) {
  return (
    <View className="mb-4 flex-row">
      {["Your course", "Target job", "Prepare"].map((label, index) => {
        const isDone = index < done;
        const isNow = index === done;
        return (
          <View key={label} accessible accessibilityLabel={`${t(label)}${isDone ? ` ${t("Done")}` : ""}`} className="flex-1 items-center px-1">
            {index ? <View className={`absolute right-1/2 top-[13px] h-[2px] w-full ${index <= done ? "bg-[#17694F]" : "bg-[#14342A]/15"}`} /> : null}
            <View className={`h-7 w-7 items-center justify-center rounded-full ${isDone ? "bg-[#17694F]" : isNow ? "bg-[#14342A]" : "bg-[#E4DECF]"}`}>
              {isDone ? <Ionicons name="checkmark" size={16} color="#F4EFE2" /> : <Text className={`text-[13px] leading-[18px] font-sg-bold ${isNow ? "text-[#F2B632]" : "text-sg-muted"}`}>{index + 1}</Text>}
            </View>
            <Text className={`mt-1.5 text-center text-[13px] leading-[18px] ${isNow ? "font-sg-bold text-sg-text" : "font-sg-medium text-sg-muted"}`}>{t(label)}</Text>
          </View>
        );
      })}
    </View>
  );
}

// One clear next step: set up, pick a target job, or carry on preparing for it.
export function CollegeHero({ navigation, stateBoard, classValue }) {
  const { lang, t, setLanguage } = useCareerLanguage(stateBoard);
  const { ready, profile, goals } = useJobStore();
  const hasProfile = profile && !isProfileOutdated(profile, classValue);
  const target = useTargetJob();
  const job = hasProfile ? target.job : null;
  const { plans } = usePrepPlans();
  const hasPlan = Boolean(job && findPrepPlan(plans, job.id));
  const examGoal = target.exam ? goals[target.exam.id] : null;
  const progress = job && target.exam && examGoal ? goalProgress(target.exam, examGoal, profile) : null;
  const event = job ? nextEvent(job.id) : null;
  const openJobs = () => navigation.navigate("JobsHomeScreen", { stateBoard, classValue });

  return (
    <View style={{ opacity: ready ? 1 : 0 }}>
      {/* Telugu and Kannada boards start in their language, so the switch must be on the first screen. */}
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="flex-1 pr-3 text-[17px] leading-[24px] font-sg-bold text-[#F4EFE2]">{t(job ? "Your target job" : "Start here")}</Text>
        <LanguageBar lang={lang} onChange={setLanguage} />
      </View>

      {job ? (
        <HallTicket
          onPress={() => openJob(navigation, job, stateBoard)}
          label={t(job.name)}
          top={
            <View className="flex-row items-end">
              <View className="flex-1 pr-3">
                <Text className="text-[28px] leading-[36px] font-sg-display text-sg-text">{t(job.name)}</Text>
                <Text numberOfLines={2} className="text-[14px] leading-[20px] font-sg-medium text-sg-muted">{t(job.full)}</Text>
              </View>
              {event ? (
                <View className="max-w-[45%] items-end">
                  <Text className="text-[24px] leading-[32px] font-sg-display text-[#C4481A]">{countdownText(daysUntil(event.date), t)}</Text>
                  <Text className="text-right text-[13px] leading-[18px] font-sg-medium text-sg-muted">{t(event.type)}</Text>
                  <Text className="text-right text-[13px] leading-[18px] font-sg-bold text-sg-text">{formatDate(event.date)}</Text>
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={20} color="#5F6A63" />
              )}
            </View>
          }
          bottom={
            <>
              {progress ? (
                <View className="mb-4">
                  <Text className="mb-2 text-[14px] leading-[20px] font-sg-semibold text-sg-text">{t("{done} of {total} topics done", progress)}</Text>
                  <View className="h-2 overflow-hidden rounded-full bg-[#E4DECF]">
                    <View className="h-full rounded-full bg-[#17694F]" style={{ width: `${progress.percent}%` }} />
                  </View>
                </View>
              ) : null}
              <MainButton
                label={t(hasPlan ? "Where to start" : "Continue preparing")}
                onPress={() => (hasPlan ? navigation.navigate("PrepStartScreen", { jobId: job.id, stateBoard }) : openJob(navigation, job, stateBoard))}
              />
              <Pressable onPress={openJobs} accessibilityRole="button" className="-mb-3 mt-1 min-h-[44px] items-center justify-center active:opacity-60">
                <Text className="text-[14px] font-sg-bold text-[#0F6E78]">{t(target.picked ? "Change target job" : "Pick your target job")}</Text>
              </Pressable>
            </>
          }
        />
      ) : (
        <HallTicket
          top={
            <>
              <Text className="text-[26px] leading-[34px] font-sg-display text-sg-text">{t(hasProfile ? "Pick your target job" : "Find your dream job")}</Text>
              <Text className="mt-1 text-[15px] leading-[22px] font-sg-medium text-sg-muted">
                {t(hasProfile ? "Choose the job you want. Your plan, quizzes and report follow it." : "Tell us what you study and see the jobs you can apply for.")}
              </Text>
            </>
          }
          bottom={
            <>
              <Steps done={hasProfile ? 1 : 0} t={t} />
              <MainButton label={t(hasProfile ? "See jobs for me" : "Choose your course")} onPress={openJobs} />
            </>
          }
        />
      )}
    </View>
  );
}

function Shortcut({ icon, color, label, width, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width }} className="items-center px-1 active:opacity-60">
      <View className="h-14 w-14 items-center justify-center rounded-[16px]" style={{ backgroundColor: color }}>
        <Ionicons name={icon} size={25} color="#F4EFE2" />
      </View>
      <Text className="mt-1.5 text-center text-[13px] leading-[18px] font-sg-semibold text-sg-text">{label}</Text>
    </Pressable>
  );
}

function Door({ icon, color, title, count, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" className="min-h-[132px] flex-1 justify-between rounded-[20px] p-4 active:opacity-85" style={{ backgroundColor: color }}>
      <View className="flex-row items-center justify-between">
        <Ionicons name={icon} size={28} color="#F2B632" />
        <Ionicons name="arrow-forward" size={18} color="#F4EFE2" />
      </View>
      <View className="mt-3">
        <Text className="text-[18px] leading-[25px] font-sg-display text-[#F4EFE2]">{title}</Text>
        {count ? <Text className="text-[14px] leading-[20px] font-sg-medium text-[#F4EFE2]">{count}</Text> : null}
      </View>
    </Pressable>
  );
}

export function CollegeBody({ navigation, stateBoard, classValue, onCommunity, promo }) {
  const { t } = useCareerLanguage(stateBoard);
  const { profile: savedProfile, goals, followed, addGoal } = useJobStore();
  const showAd = useCareerInterstitial();
  const profile = savedProfile && !isProfileOutdated(savedProfile, classValue) ? savedProfile : null;
  const target = useTargetJob();
  const job = profile ? target.job : null;
  const { plans: dayPlans } = useDayPlans();
  const companyJobs = useOpenTechJobs(profile);
  const today = localDay();

  const open = (item) => {
    showAd();
    openJob(navigation, item, stateBoard);
  };
  const openJobs = (params) => {
    showAd();
    navigation.navigate("JobsHomeScreen", { stateBoard, classValue, ...params });
  };
  // Every target job can practise: on its exam page when it has a verified one, otherwise on the common topics.
  const practise = () => {
    if (target.picked) addGoal(target.goalId);
    if (target.exam?.verified) navigation.navigate("JobDetailScreen", { examId: target.exam.id, stateBoard, initialTab: "practice" });
    else navigation.navigate("CommonPracticeScreen", { jobId: job.id, stateBoard });
  };

  const shortcuts = job
    ? [
        ...findDayPlans(dayPlans, job.id).map((plan) => ({ key: plan.id, icon: "calendar", color: "#8C2F4B", label: t(plan.short), onPress: () => navigation.navigate("DayPlanScreen", { jobId: job.id, planId: plan.id, stateBoard }) })),
        ...(PRACTICE_ENABLED ? [{ key: "practice", icon: "flash", color: "#C4481A", label: t("Practice quiz"), onPress: practise }] : []),
        ...(PRACTICE_ENABLED && target.goal ? [{ key: "report", icon: "analytics", color: "#6B4E9B", label: t("My report"), onPress: () => navigation.navigate("MyReportScreen", { jobId: job.id, stateBoard }) }] : []),
        { key: "details", icon: "document-text", color: "#2B6A8F", label: t("Exam details"), onPress: () => open(job) },
        { key: "saved", icon: "bookmark", color: "#0F6E78", label: t("Saved jobs"), onPress: () => navigation.navigate("SavedJobsScreen", { stateBoard }) },
      ]
    : [];

  const fitting = profile
    ? jobsForState(stateBoard).filter((item) => !item.company && ![STATUS.NOT_ELIGIBLE, STATUS.AGE_LIMIT].includes(checkJob(item, profile, JOB_EXAMS.find((exam) => exam.id === item.examId)).status))
    : [];
  // The target job is already the ticket, so only the other goals are listed here.
  const goalExams = profile ? JOB_EXAMS.filter((exam) => goals[exam.id] && exam.id !== target.exam?.id) : [];

  return (
    <>
      {shortcuts.length ? (
        <View className="-mx-1 mb-6 mt-1 flex-row flex-wrap" style={{ rowGap: 16 }}>
          {shortcuts.map(({ key, ...item }) => <Shortcut key={key} width={`${100 / Math.min(shortcuts.length, 4)}%`} {...item} />)}
        </View>
      ) : null}

      <View className="mb-6 mt-1 flex-row" style={{ gap: 12 }}>
        <Door icon="business" color="#2B6A8F" title={t("Government jobs")} count={fitting.length ? t("{count} jobs", { count: fitting.length }) : t("Exams, banks, railways and more")} onPress={() => openJobs({ tab: "government" })} />
        <Door icon="laptop" color="#0F6E78" title={t("Company jobs")} count={companyJobs.length ? t("{count} openings", { count: companyJobs.length }) : t("Fresher and experienced")} onPress={() => openJobs({ tab: "company" })} />
      </View>

      <FollowedCountdowns navigation={navigation} stateBoard={stateBoard} />
      {profile && !followed.length ? <UpcomingDates jobs={fitting} onOpen={open} t={t} /> : null}

      {goalExams.length ? (
        <View className="mb-4">
          <SectionTitle title={t("My goals")} />
          {goalExams.map((exam) => (
            <GoalCard key={exam.id} exam={exam} goal={goals[exam.id]} profile={profile} t={t} onPress={() => { showAd(); navigation.navigate("JobDetailScreen", { examId: exam.id, stateBoard }); }} />
          ))}
        </View>
      ) : null}

      {companyJobs.length ? (
        <>
          <SectionTitle title={t("Latest company jobs")} action={t("See all")} onAction={() => openJobs({ tab: "company" })} />
          <Sheet>
            {companyJobs.slice(0, 3).map(({ job: item }) => <TechJobRow key={item.id} job={item} today={today} t={t} />)}
          </Sheet>
        </>
      ) : null}

      {promo}

      <Sheet className="mb-4">
        <SheetRow icon="school" title={t("All courses")} detail={t("See the jobs each course opens")} onPress={() => navigation.navigate("CoursesScreen", { stateBoard })} />
        <SheetRow icon="logo-whatsapp" color="#17694F" title={t("Join the community")} onPress={onCommunity} />
      </Sheet>
    </>
  );
}
