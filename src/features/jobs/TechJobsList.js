import React, { useState } from "react";
import { ActivityIndicator, Linking, Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import SGEmptyState from "../../design-system/components/SGEmptyState";
import { GoodToKnow } from "../career/careerUi";
import { COURSES } from "./jobsData";
import { ChipRow, CompanyLetter, SectionTitle, Sheet } from "./jobsUi";
import { daysBetween, isNew, isOpenToMe, listTechJobs, localDay, programsFor, TECH_FIELDS, TECH_STATUS } from "./techJobs";
import useTechJobs, { loadTechJobs } from "./techJobsStore";

const PAGE = 10;
const STALE_DAYS = 7;
const COURSE_NAMES = { any: "Any degree", mtech: "M.Tech" };
const courseName = (id) => COURSE_NAMES[id] || COURSES.find((item) => item.id === id)?.label || id;
const showDate = (date) => date.split("-").reverse().join("-");
const workType = (job) => (job.type === "internship" ? "Internship" : "Full-time job");

const STATUS_UI = {
  [TECH_STATUS.FITS]: { label: "Matches your course", icon: "checkmark-circle", color: "#1C7C55" },
  [TECH_STATUS.CHECK_FINAL]: { label: "Matches your course. Check if final year can apply", icon: "time", color: "#8A5B00" },
  [TECH_STATUS.CHECK_COURSE]: { label: "Check the course rule in the posting", icon: "alert-circle", color: "#8A5B00" },
  [TECH_STATUS.LATER]: { label: "Open when you finish your course", icon: "hourglass", color: "#2B6A8F" },
  [TECH_STATUS.OTHER_BATCH]: { label: "For another passing year", icon: "close-circle", color: "#5F6A63" },
  [TECH_STATUS.OTHER_COURSE]: { label: "Not eligible with this course", icon: "close-circle", color: "#5F6A63" },
};

const open = (url) => Linking.openURL(url).catch(() => {});

const postedText = (job, today, t) => {
  const days = daysBetween(job.postedOn, today);
  return days <= 0 ? t("Posted today") : days === 1 ? t("Posted yesterday") : t("Posted {count} days ago", { count: days });
};

// How many company openings this student can look at, for the tab and the home page.
export function useOpenTechJobs(profile) {
  const { jobs } = useTechJobs();
  return listTechJobs(jobs, profile, localDay()).filter(({ status }) => isOpenToMe(status));
}

export function TechJobRow({ job, today, t }) {
  return (
    <Pressable onPress={() => open(job.link)} accessibilityRole="link" className="min-h-[68px] flex-row items-center px-4 py-3 active:bg-sg-bg2">
      <CompanyLetter name={job.company} />
      <View className="ml-3 flex-1 pr-2">
        <Text numberOfLines={2} className="text-[15px] leading-[21px] font-sg-bold text-sg-text">{job.title}</Text>
        <Text numberOfLines={1} className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">
          {[job.company, job.locations[0]].join(", ")}
        </Text>
      </View>
      {isNew(job, today) ? <NewTag t={t} /> : <Ionicons name="open-outline" size={18} color="#5F6A63" />}
    </Pressable>
  );
}

const NewTag = ({ t }) => (
  <View className="rounded-[8px] bg-[#F2B632] px-2 py-0.5">
    <Text className="text-[12px] leading-[18px] font-sg-bold text-[#14342A]">{t("New")}</Text>
  </View>
);

function Fact({ label, value }) {
  return (
    <View className="mt-2">
      <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{label}</Text>
      <Text className="text-[15px] leading-[22px] font-sg-semibold text-sg-text">{value}</Text>
    </View>
  );
}

function TechJobCard({ job, status, hasProfile, today, t }) {
  const [more, setMore] = useState(false);
  const ui = STATUS_UI[status];
  const courses = job.courses.map((id) => t(courseName(id))).join(", ");
  return (
    <View className="mb-3 rounded-[18px] bg-sg-surface p-4">
      <View className="flex-row items-start">
        <CompanyLetter name={job.company} />
        <View className="ml-3 flex-1">
          <Text className="text-[17px] leading-[24px] font-sg-display text-sg-text">{job.title}</Text>
          <Text className="text-[14px] leading-[20px] font-sg-semibold text-sg-muted">{job.company}</Text>
        </View>
        {isNew(job, today) ? <View className="ml-2"><NewTag t={t} /></View> : null}
      </View>

      <Text className="mt-2.5 text-[14px] leading-[21px] font-sg-medium text-sg-text">
        {[t(workType(job)), job.locations.join(", ")].join(", ")}
      </Text>
      {hasProfile ? (
        <View className="mt-1 flex-row items-start">
          <Ionicons name={ui.icon} size={16} color={ui.color} style={{ marginTop: 2 }} />
          <Text className="ml-1.5 flex-1 text-[14px] leading-[21px] font-sg-bold" style={{ color: ui.color }}>{t(ui.label)}</Text>
        </View>
      ) : null}

      {more ? (
        <View className="mt-2 border-t border-sg-border">
          {courses ? <Fact label={t("Courses")} value={courses} /> : null}
          {job.batch.length ? <Fact label={t("Passing year")} value={job.batch.join(", ")} /> : null}
          {job.experience ? <Fact label={t("Experience")} value={t(job.experience)} /> : null}
          {job.asks ? <Fact label={t("What the company asks")} value={job.asks} /> : null}
          {job.premier ? <Fact label={t("Colleges")} value={t("Asks for selected colleges. Read the posting.")} /> : null}
          {job.lastDate ? <Fact label={t("Last date")} value={showDate(job.lastDate)} /> : null}
          <Text className="mt-2 text-[13px] leading-[19px] font-sg-medium text-sg-muted">{postedText(job, today, t)}</Text>
        </View>
      ) : null}

      <View className="mt-3 flex-row" style={{ gap: 10 }}>
        <Pressable
          onPress={() => setMore((value) => !value)}
          accessibilityRole="button"
          accessibilityState={{ expanded: more }}
          accessibilityLabel={`${t(more ? "Hide details" : "Who can apply")}: ${job.title}`}
          className="min-h-[48px] flex-1 flex-row items-center justify-center rounded-[14px] border border-sg-border px-2 active:bg-sg-bg2"
        >
          <Text className="shrink text-center text-[15px] leading-[21px] font-sg-bold text-sg-text">{t(more ? "Hide details" : "Who can apply")}</Text>
          <Ionicons name={more ? "chevron-up" : "chevron-down"} size={16} color="#1D2A24" style={{ marginLeft: 6 }} />
        </Pressable>
        <Pressable
          onPress={() => open(job.link)}
          accessibilityRole="link"
          accessibilityLabel={`${t("Apply")}: ${job.title}, ${job.company}`}
          className="min-h-[48px] flex-1 flex-row items-center justify-center rounded-[14px] bg-[#F2B632] px-2 active:opacity-85"
        >
          <Text className="shrink text-center text-[15px] leading-[21px] font-sg-bold text-[#14342A]">{t("Apply")}</Text>
          <Ionicons name="open-outline" size={16} color="#14342A" style={{ marginLeft: 6 }} />
        </Pressable>
      </View>
    </View>
  );
}

// The Company jobs tab of the jobs page.
export default function TechJobsList({ profile, t }) {
  const { status: loadStatus, updatedOn, jobs, programs } = useTechJobs();
  const [field, setField] = useState(null);
  const [internsOnly, setInternsOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [showOther, setShowOther] = useState(false);
  const today = localDay();

  const inType = listTechJobs(jobs, profile, today).filter(({ job }) => !internsOnly || job.type === "internship");
  const openInType = inType.filter(({ status }) => isOpenToMe(status));
  const forMe = openInType.filter(({ job }) => !field || job.field === field);
  const others = inType.filter(({ job, status }) => !isOpenToMe(status) && (!field || job.field === field));
  const countField = (id) => openInType.filter(({ job }) => job.field === id).length;
  const officialPages = programsFor(programs, profile);
  const card = ({ job, status }) => <TechJobCard key={job.id} job={job} status={status} hasProfile={Boolean(profile)} today={today} t={t} />;

  return (
    <>
      {loadStatus === "loading" ? <ActivityIndicator size="large" color="#0F6E78" style={{ marginVertical: 32 }} /> : null}
      {loadStatus === "offline" ? (
        <SGEmptyState title={t("Could not load the jobs")} subtitle={t("Check your internet and try again.")} actionLabel={t("Try again")} onActionPress={loadTechJobs} />
      ) : null}

      {loadStatus === "ready" ? (
        <>
          <ChipRow
            value={field}
            onChange={(value) => {
              setField(value);
              setLimit(PAGE);
            }}
            options={[
              { value: null, label: t("All jobs"), count: openInType.length },
              ...TECH_FIELDS.filter((item) => item.id === field || countField(item.id)).map((item) => ({ value: item.id, label: t(item.label), count: countField(item.id) })),
            ]}
          />
          <View className="mb-3 min-h-[44px] flex-row items-center">
            <Text className="flex-1 pr-3 text-[13px] leading-[19px] font-sg-medium text-sg-muted">
              {updatedOn ? t("Updated on {date}", { date: showDate(updatedOn) }) : ""}
              {updatedOn && daysBetween(updatedOn, today) > STALE_DAYS ? `. ${t("This list is old. Some jobs may be closed.")}` : ""}
            </Text>
            <Pressable
              onPress={() => {
                setInternsOnly((value) => !value);
                setLimit(PAGE);
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: internsOnly }}
              className="min-h-[44px] flex-row items-center active:opacity-70"
            >
              <Ionicons name={internsOnly ? "checkbox" : "square-outline"} size={22} color="#0F6E78" />
              <Text className="ml-2 text-[14px] leading-[20px] font-sg-bold text-sg-text">{t("Internships only")}</Text>
            </Pressable>
          </View>

          {forMe.slice(0, limit).map(card)}
          {!forMe.length ? <SGEmptyState title={t("No openings here right now")} subtitle={t("Try another type of work, or check the official fresher pages below.")} /> : null}
          {forMe.length > limit ? (
            <Pressable onPress={() => setLimit(limit + PAGE)} accessibilityRole="button" className="mb-2 min-h-[48px] items-center justify-center rounded-[14px] border border-sg-border active:bg-sg-bg2">
              <Text className="text-[15px] font-sg-bold text-sg-text">{t("Show more")}</Text>
            </Pressable>
          ) : null}
          {others.length ? (
            <Pressable onPress={() => setShowOther((value) => !value)} accessibilityRole="button" className="mb-2 min-h-[48px] items-center justify-center active:opacity-60">
              <Text className="text-[14px] font-sg-bold text-[#0F6E78]">
                {t(showOther ? "Hide jobs not open to you" : "Show {count} jobs not open to you", { count: others.length })}
              </Text>
            </Pressable>
          ) : null}
          {showOther ? others.map(card) : null}

          {officialPages.length ? (
            <View className="mt-4">
              <SectionTitle title={t("Official fresher pages")} hint={t("Big companies open drives here. See what is open now.")} />
              <Sheet>
                {officialPages.map((item) => (
                  <Pressable
                    key={`${item.company}-${item.name}`}
                    onPress={() => open(item.link)}
                    accessibilityRole="link"
                    className="min-h-[64px] flex-row items-center px-4 py-2.5 active:bg-sg-bg2"
                  >
                    <CompanyLetter name={item.company} />
                    <View className="ml-3 flex-1 pr-2">
                      <Text className="text-[16px] leading-[23px] font-sg-bold text-sg-text">{item.company}</Text>
                      <Text className="text-[13px] leading-[19px] font-sg-medium text-sg-muted">{item.name}</Text>
                    </View>
                    <Ionicons name="open-outline" size={18} color="#5F6A63" />
                  </Pressable>
                ))}
              </Sheet>
            </View>
          ) : null}
        </>
      ) : null}

      <GoodToKnow title={t("Never pay for a job")} text={t("A real company never asks for money to give you a job or an interview. Apply only on the company's own page. StudyGarage does not run these jobs.")} />
    </>
  );
}
