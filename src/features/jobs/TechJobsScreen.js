import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import SGSectionHeader from "../../design-system/components/SGSectionHeader";
import SGSelect from "../../design-system/components/SGSelect";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, GoodToKnow, LanguageBar } from "../career/careerUi";
import { COURSES, isProfileOutdated } from "./jobsData";
import { daysBetween, isNew, isOpenToMe, listTechJobs, localDay, programsFor, TECH_FIELDS, TECH_STATUS } from "./techJobs";
import useTechJobs, { loadTechJobs } from "./techJobsStore";
import useJobStore from "./useJobStore";

const PAGE = 15;
const STALE_DAYS = 7;
const COURSE_NAMES = { any: "Any degree", mtech: "M.Tech" };
const courseName = (id) => COURSE_NAMES[id] || COURSES.find((item) => item.id === id)?.label || id;

const STATUS_UI = {
  [TECH_STATUS.FITS]: { label: "Matches your course", icon: "checkmark-circle", color: "#1C7C55" },
  [TECH_STATUS.CHECK_FINAL]: { label: "Matches your course. Check if final year can apply", icon: "time", color: "#8A5B00" },
  [TECH_STATUS.CHECK_COURSE]: { label: "Check the course rule in the posting", icon: "alert-circle", color: "#8A5B00" },
  [TECH_STATUS.LATER]: { label: "Open when you finish your course", icon: "hourglass", color: "#2B6A8F" },
  [TECH_STATUS.OTHER_BATCH]: { label: "For another passing year", icon: "close-circle", color: "#5F6A63" },
  [TECH_STATUS.OTHER_COURSE]: { label: "Not eligible with this course", icon: "close-circle", color: "#5F6A63" },
};

const open = (url) => Linking.openURL(url).catch(() => {});

function Line({ icon, text }) {
  return (
    <View className="mt-1 flex-row items-start">
      <Ionicons name={icon} size={14} color="#5F6A63" style={{ marginTop: 3 }} />
      <Text className="ml-1.5 flex-1 text-[14px] leading-[20px] font-sg-medium text-sg-text">{text}</Text>
    </View>
  );
}

function TechJobCard({ job, status, hasProfile, today, t }) {
  const field = TECH_FIELDS.find((item) => item.id === job.field);
  const ui = STATUS_UI[status];
  const posted = daysBetween(job.postedOn, today);
  return (
    <View className="mb-2.5 rounded-[18px] bg-sg-surface p-4">
      <View className="flex-row items-start">
        <View className="h-11 w-11 items-center justify-center rounded-[13px]" style={{ backgroundColor: field.color }}>
          <Ionicons name={field.icon} size={20} color="#F4EFE2" />
        </View>
        <View className="ml-3 flex-1">
          <Text className="text-[16px] leading-[23px] font-sg-display text-sg-text">{job.title}</Text>
          <Text className="text-[14px] leading-[20px] font-sg-semibold text-sg-muted">
            {[job.company, t(job.type === "internship" ? "Internship" : "Full-time job")].join(" · ")}
          </Text>
        </View>
        {isNew(job, today) ? (
          <View className="ml-2 rounded-[8px] bg-[#F2B632] px-2 py-0.5">
            <Text className="text-[12px] leading-[17px] font-sg-bold text-[#14342A]">{t("New")}</Text>
          </View>
        ) : null}
      </View>

      <View className="mt-2">
        <Line icon="location" text={job.locations.join(", ")} />
        {job.courses.length ? <Line icon="school" text={job.courses.map((id) => t(courseName(id))).join(", ")} /> : null}
        {job.batch.length ? <Line icon="calendar" text={t("Passing year: {years}", { years: job.batch.join(", ") })} /> : null}
        {job.experience ? <Line icon="briefcase" text={t("Experience: {value}", { value: t(job.experience) })} /> : null}
        {job.premier ? <Line icon="ribbon" text={t("Asks for selected colleges. Read the posting.")} /> : null}
        <Line icon="time" text={posted <= 0 ? t("Posted today") : posted === 1 ? t("Posted yesterday") : t("Posted {count} days ago", { count: posted })} />
        {job.lastDate ? <Line icon="alarm" text={t("Last date: {date}", { date: job.lastDate.split("-").reverse().join("-") })} /> : null}
      </View>

      {job.asks ? (
        <View className="mt-2.5 rounded-[12px] bg-sg-bg2 px-3 py-2">
          <Text className="text-[13px] leading-[19px] font-sg-bold text-sg-muted">{t("What the company asks")}</Text>
          <Text className="text-[14px] leading-[20px] font-sg-medium text-sg-text">{job.asks}</Text>
        </View>
      ) : null}

      {hasProfile ? (
        <View className="mt-2.5 flex-row items-start">
          <Ionicons name={ui.icon} size={15} color={ui.color} style={{ marginTop: 3 }} />
          <Text className="ml-1.5 flex-1 text-[14px] leading-[20px] font-sg-bold" style={{ color: ui.color }}>{t(ui.label)}</Text>
        </View>
      ) : null}

      <Pressable
        onPress={() => open(job.link)}
        accessibilityRole="link"
        accessibilityLabel={`${t("See and apply")}: ${job.title}, ${job.company}`}
        className="mt-3 min-h-[48px] flex-row items-center justify-center rounded-[14px] bg-sg-board px-4 active:opacity-90"
      >
        <Text className="text-[15px] font-sg-bold text-[#F2B632]">{t("See and apply")}</Text>
        <Ionicons name="open-outline" size={16} color="#F2B632" style={{ marginLeft: 8 }} />
      </Pressable>
    </View>
  );
}

// The way in, shown on the college home and the jobs page.
export function TechJobsButton({ navigation, stateBoard, classValue, t }) {
  const { jobs } = useTechJobs();
  const { profile } = useJobStore();
  const mine = profile && !isProfileOutdated(profile, classValue) ? profile : null;
  const count = listTechJobs(jobs, mine, localDay()).filter(({ status }) => isOpenToMe(status)).length;
  return (
    <Pressable
      onPress={() => navigation.navigate("TechJobsScreen", { stateBoard, classValue })}
      accessibilityRole="button"
      className="mb-4 min-h-[68px] flex-row items-center rounded-[18px] bg-[#0F6E78] px-4 py-3 active:opacity-90"
    >
      <Ionicons name="laptop" size={24} color="#F2B632" />
      <View className="mx-3 flex-1">
        <Text className="text-[16px] leading-[23px] font-sg-display text-[#F4EFE2]">{t("Fresher jobs and internships")}</Text>
        <Text className="text-[13px] leading-[19px] font-sg-medium text-[#F4EFE2]">
          {count ? t("{count} openings for you to check", { count }) : t("Software and company jobs, for Degree, B.Tech, MCA and MBA")}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#F4EFE2" />
    </Pressable>
  );
}

export default function TechJobsScreen({ navigation, route }) {
  const { stateBoard, classValue } = route?.params || {};
  const { lang, t, setLanguage } = useCareerLanguage(stateBoard);
  const { ready, profile: savedProfile } = useJobStore();
  const { status: loadStatus, updatedOn, jobs, programs } = useTechJobs();
  const [field, setField] = useState(null);
  const [type, setType] = useState(null);
  const [limit, setLimit] = useState(PAGE);
  const [showOther, setShowOther] = useState(false);
  const profile = savedProfile && !isProfileOutdated(savedProfile, classValue) ? savedProfile : null;
  const today = localDay();

  const all = listTechJobs(jobs, profile, today);
  const inType = all.filter(({ job }) => !type || job.type === type);
  const shown = inType.filter(({ job }) => !field || job.field === field);
  const forMe = shown.filter(({ status }) => isOpenToMe(status));
  const others = shown.filter(({ status }) => !isOpenToMe(status));
  const countField = (id) => inType.filter(({ job, status }) => job.field === id && isOpenToMe(status)).length;
  const officialPages = programsFor(programs, profile);
  // push, because the jobs page may already be open below this one.
  const editProfile = () => navigation.push("JobsHomeScreen", { stateBoard, classValue, editProfile: true });
  const pick = (setter) => (value) => {
    setter(value);
    setLimit(PAGE);
  };
  const card = ({ job, status }) => <TechJobCard key={job.id} job={job} status={status} hasProfile={Boolean(profile)} today={today} t={t} />;

  return (
    <CareerPage>
      <ScreenHeader
        tone="teal"
        icon="laptop"
        title={t("Fresher jobs and internships")}
        subtitle={t("From companies' own job pages. Updated every day.")}
        right={<LanguageBar lang={lang} onChange={setLanguage} />}
      />

      {ready ? (
        <Pressable onPress={editProfile} accessibilityRole="button" className="mb-4 min-h-[56px] flex-row items-center rounded-[18px] bg-sg-board px-4 py-3 active:opacity-90">
          <Text className="flex-1 pr-2 text-[15px] leading-[22px] font-sg-bold text-[#F4EFE2]">
            {profile
              ? [t(courseName(profile.course)), profile.passYear ? t("Passing year: {years}", { years: profile.passYear }) : null].filter(Boolean).join(" · ")
              : t("Tell us your course to see the jobs that fit you")}
          </Text>
          <Text className="text-[15px] font-sg-bold text-[#F2B632]">{t(profile ? "Change" : "Get started")}</Text>
        </Pressable>
      ) : null}

      {loadStatus === "loading" ? <ActivityIndicator size="large" color="#0F6E78" style={{ marginVertical: 32 }} /> : null}
      {loadStatus === "offline" ? (
        <SGEmptyState title={t("Could not load the jobs")} subtitle={t("Check your internet and try again.")} actionLabel={t("Try again")} onActionPress={loadTechJobs} />
      ) : null}

      {loadStatus === "ready" ? (
        <>
          <SGSelect
            label={t("Type of work")}
            value={field}
            onChange={pick(setField)}
            options={[
              { value: null, label: t("All jobs"), hint: String(inType.filter(({ status }) => isOpenToMe(status)).length) },
              ...TECH_FIELDS.filter((item) => item.id === field || countField(item.id)).map((item) => ({ value: item.id, label: t(item.label), hint: String(countField(item.id)) })),
            ]}
          />
          <SGSelect
            label={t("Job or internship")}
            value={type}
            onChange={pick(setType)}
            options={[{ value: null, label: t("Both") }, { value: "job", label: t("Full-time job") }, { value: "internship", label: t("Internship") }]}
          />
          {updatedOn ? (
            <Text className="mb-3 text-[13px] leading-[19px] font-sg-medium text-sg-muted">
              {t("Updated on {date}", { date: updatedOn.split("-").reverse().join("-") })}
              {daysBetween(updatedOn, today) > STALE_DAYS ? ` · ${t("This list is old. Some jobs may be closed.")}` : ""}
            </Text>
          ) : null}

          {forMe.slice(0, limit).map(card)}
          {!forMe.length ? <SGEmptyState title={t("No openings here right now")} subtitle={t("Try another type of work, or check the official fresher pages below.")} /> : null}
          {forMe.length > limit ? (
            <Pressable onPress={() => setLimit(limit + PAGE)} accessibilityRole="button" className="mb-2 min-h-[48px] items-center justify-center">
              <Text className="text-[15px] font-sg-bold text-[#0F6E78]">{t("Show more")}</Text>
            </Pressable>
          ) : null}

          {others.length ? (
            <Pressable onPress={() => setShowOther((value) => !value)} accessibilityRole="button" className="mb-2 min-h-[48px] items-center justify-center">
              <Text className="text-[14px] font-sg-bold text-[#0F6E78]">
                {t(showOther ? "Hide jobs not open to you" : "Show {count} jobs not open to you", { count: others.length })}
              </Text>
            </Pressable>
          ) : null}
          {showOther ? others.map(card) : null}

          {officialPages.length ? (
            <View className="mt-3">
              <SGSectionHeader title={t("Official fresher pages")} subtitle={t("Big companies open drives here. See what is open now.")} className="mb-3" />
              <View className="mb-4 overflow-hidden rounded-[18px] bg-sg-surface">
                {officialPages.map((item, index) => (
                  <Pressable
                    key={`${item.company}-${item.name}`}
                    onPress={() => open(item.link)}
                    accessibilityRole="link"
                    className={`min-h-[60px] flex-row items-center px-4 py-2.5 active:bg-sg-bg2 ${index ? "border-t border-sg-border" : ""}`}
                  >
                    <View className="flex-1 pr-2">
                      <Text className="text-[16px] leading-[23px] font-sg-bold text-sg-text">{item.company}</Text>
                      <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">
                        {[item.name, item.courses.map((id) => t(courseName(id))).join(", ")].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                    <Ionicons name="open-outline" size={18} color="#0F6E78" />
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </>
      ) : null}

      <GoodToKnow title={t("Never pay for a job")} text={t("A real company never asks for money to give you a job or an interview. Apply only on the company's own page. StudyGarage does not run these jobs.")} />
    </CareerPage>
  );
}
