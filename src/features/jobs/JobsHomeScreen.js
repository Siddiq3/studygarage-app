import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import ScreenHeader from "../../design-system/components/ScreenHeader";
import useCareerLanguage from "../career/careerI18n";
import { CareerPage, LanguageBar, useCareerInterstitial } from "../career/careerUi";
import { byStatus, checkJob, STATUS } from "./eligibility";
import { openJob } from "./CoursesScreen";
import { JOB_CATEGORIES, JOBS, jobsForState } from "./jobsCatalog";
import { FollowedCountdowns } from "./ExamCountdown";
import JobRow from "./JobRow";
import SGSelect from "../../design-system/components/SGSelect";
import { ChipGrid, ChipRow, MainButton, SectionTitle, Sheet, SheetRow, Tabs } from "./jobsUi";
import TechJobsList from "./TechJobsList";
import { BRANCHES, BSC_SUBJECTS, COURSES, EXPERIENCE_YEARS, experienceLabel, goalProgress, INTER_GROUP_CHOICES, isProfileOutdated, JOB_EXAMS, passYears, STAGES } from "./jobsData";
import useJobStore from "./useJobStore";

const AGE_MIN = 17;
const AGE_MAX = 40;
const INTER_STAGES = [
  { id: "early", label: "First year of Inter" },
  { id: "final", label: "Second year of Inter" },
  { id: "completed", label: "Inter passed" },
];

const AGES = Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, index) => AGE_MIN + index);

function ProfileForm({ initial, classValue, onSave, t }) {
  const isBTech = classValue === "BTech";
  const isInter = classValue === "Inter";
  const courses = COURSES.filter((item) => (classValue === "Degree" ? item.id !== "btech" : true));
  const [interGroup, setInterGroup] = useState(initial?.interGroup || null);
  const [course, setCourse] = useState(isBTech ? "btech" : isInter ? "inter" : initial?.course || null);
  const [branch, setBranch] = useState(initial?.branch || null);
  const [stage, setStage] = useState(initial?.stage || null);
  const [passYear, setPassYear] = useState(initial?.passYear ?? null);
  const [experience, setExperience] = useState(initial?.experience ?? null);
  const [age, setAge] = useState(initial?.age ?? null);
  const branchChoices = course === "btech" ? BRANCHES : course === "bsc" ? BSC_SUBJECTS : null;
  const ready = course && stage && (!branchChoices || branch) && (!isInter || interGroup) && (isInter || stage !== "completed" || experience != null);
  const toOptions = (items) => items.map((item) => ({ value: item.id, label: t(item.label) }));

  return (
    <>
      <Text className="mb-5 text-[16px] leading-[24px] font-sg-medium text-sg-muted">
        {t("Tell us about your studies. We show only the jobs that fit.")}
      </Text>

      {isInter || isBTech ? null : (
        <ChipGrid
          title={t("What are you studying?")}
          value={course}
          options={toOptions(courses)}
          onChange={(next) => {
            setCourse(next);
            setBranch(null);
          }}
        />
      )}
      {branchChoices ? (
        <ChipGrid title={t(course === "bsc" ? "Which subject?" : "Which branch?")} value={branch} options={toOptions(branchChoices)} onChange={setBranch} />
      ) : null}
      {isInter ? <ChipGrid title={t("Your Inter group")} value={interGroup} options={toOptions(INTER_GROUP_CHOICES)} onChange={setInterGroup} /> : null}
      <ChipGrid title={t(isInter ? "Where are you in Inter?" : "Where are you in your degree?")} value={stage} options={toOptions(isInter ? INTER_STAGES : STAGES)} onChange={setStage} />
      {!isInter && stage === "completed" ? (
        <ChipGrid
          title={t("Your work experience")}
          value={experience}
          options={EXPERIENCE_YEARS.map((years) => ({ value: years, label: experienceLabel(years, t) }))}
          onChange={setExperience}
        />
      ) : null}
      {isInter ? null : (
        <ChipGrid
          title={t("Your passing year (optional)")}
          value={passYear}
          options={passYears().map((item) => ({ value: item, label: String(item) }))}
          onChange={(next) => setPassYear(next === passYear ? null : next)}
        />
      )}
      {isInter ? null : (
        <SGSelect
          label={t("Your Inter group (optional)")}
          placeholder={t("Tap to choose")}
          value={interGroup}
          options={toOptions(INTER_GROUP_CHOICES)}
          onChange={setInterGroup}
        />
      )}
      <SGSelect
        label={t("Your age (optional)")}
        placeholder={t("Used only on this phone, to check age limits.")}
        value={age}
        options={AGES.map((item) => ({ value: item, label: String(item) }))}
        onChange={setAge}
      />
      <MainButton
        label={t("See jobs for me")}
        disabled={!ready}
        onPress={() => onSave({ course, branch: branchChoices ? branch : null, interGroup, stage, passYear: isInter ? null : passYear, experience: stage === "completed" ? experience : null, age })}
      />
    </>
  );
}

export function GoalCard({ exam, goal, profile, onPress, t }) {
  const { done, total, percent } = goalProgress(exam, goal, profile);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="mb-2.5 rounded-[18px] p-4 active:opacity-90"
      style={{ backgroundColor: exam.color }}
    >
      <View className="flex-row items-center">
        <Text className="flex-1 text-[19px] leading-[26px] font-sg-display text-[#F4EFE2]">{exam.name}</Text>
        <Text className="text-[15px] font-sg-bold text-[#F4EFE2]">{percent}%</Text>
      </View>
      <View className="mt-2 h-2 overflow-hidden rounded-full bg-[#F4EFE2]/25">
        <View className="h-full rounded-full bg-[#F2B632]" style={{ width: `${percent}%` }} />
      </View>
      <Text className="mt-1.5 text-[13px] leading-[19px] font-sg-medium text-[#F4EFE2]">
        {t("{done} of {total} topics done", { done, total })}
      </Text>
    </Pressable>
  );
}

// Jobs the student cannot get (another course, or outside the age limit) are left out. Best news first. A group is only a heading: each row still says the exact rule.
const GROUPS = [
  { title: "You can apply", statuses: [STATUS.ELIGIBLE_NOW, STATUS.FINAL_YEAR] },
  { title: "Check the rules first", statuses: [STATUS.CHECK_MARKS, STATUS.CHECK_NOTICE, STATUS.UNVERIFIED, STATUS.COMPANY_RULES] },
  { title: "Later", statuses: [STATUS.AFTER_RESULT, STATUS.THIRD_YEAR, STATUS.LATER, STATUS.AFTER_DEGREE] },
];
const GROUP_PREVIEW = 6;

function JobGroup({ title, rows, onOpen, t }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, GROUP_PREVIEW);
  const canToggle = rows.length > GROUP_PREVIEW;
  return (
    <View>
      <SectionTitle title={`${t(title)} (${rows.length})`} action={canToggle ? t(all ? "Show less" : "Show all") : null} onAction={() => setAll((value) => !value)} />
      <Sheet>
        {shown.map(({ job, result }) => (
          <JobRow key={job.id} flat job={job} result={result} t={t} onPress={() => onOpen(job)} />
        ))}
      </Sheet>
    </View>
  );
}

export default function JobsHomeScreen({ navigation, route }) {
  const { stateBoard, classValue, category: initialCategory, tab: initialTab } = route?.params || {};
  const { lang, t, setLanguage } = useCareerLanguage(stateBoard);
  const { ready, profile, goals, saveProfile } = useJobStore();
  const showAd = useCareerInterstitial();
  const [editing, setEditing] = useState(false);
  const [category, setCategory] = useState(initialCategory || null);
  const outdated = isProfileOutdated(profile, classValue);
  const showForm = ready && (!profile || editing || outdated);
  const hasCompanyTab = profile?.course !== "inter";
  const [picked, setTab] = useState(initialTab || "government");
  const tab = hasCompanyTab ? picked : "government";

  const open = (job) => {
    showAd();
    openJob(navigation, job, stateBoard);
  };
  const openExam = (exam) => open(JOBS.find((job) => job.examId === exam.id));

  // Private roles have no exam or notice, so they sit under Company jobs.
  const allResults = jobsForState(stateBoard)
    .map((job) => ({ job, result: checkJob(job, profile, JOB_EXAMS.find((exam) => exam.id === job.examId)) }))
    .sort(byStatus);
  const isOpen = ({ result }) => ![STATUS.NOT_ELIGIBLE, STATUS.AGE_LIMIT].includes(result.status);
  const showsRoles = ready && hasCompanyTab;
  const results = allResults.filter(({ job }) => !showsRoles || !job.company);
  const roles = allResults.filter((row) => row.job.company && isOpen(row));
  const countOpen = (id) => results.filter((row) => isOpen(row) && (!id || row.job.category === id)).length;
  const shown = results.filter(({ job }) => !category || job.category === category);
  const groups = GROUPS.map((group) => ({ ...group, rows: shown.filter(({ result }) => group.statuses.includes(result.status)) })).filter((group) => group.rows.length);

  const courseLabel = profile?.course === "inter" ? "Inter" : COURSES.find((item) => item.id === profile?.course)?.label;
  const branchLabel = [...BRANCHES, ...BSC_SUBJECTS].find((item) => item.id === profile?.branch)?.label;
  const stageLabel = (profile?.course === "inter" ? INTER_STAGES : STAGES).find((item) => item.id === profile?.stage)?.label;
  const myGoals = JOB_EXAMS.filter((exam) => goals[exam.id]);

  return (
    <CareerPage>
      <ScreenHeader compact tone="teal" title={t(showForm ? "Your studies" : "Jobs for you")} right={<LanguageBar lang={lang} onChange={setLanguage} />}>
        {ready && !showForm ? (
          <>
            <Pressable
              onPress={() => setEditing(true)}
              accessibilityRole="button"
              className="mt-2 min-h-[44px] flex-row items-center active:opacity-70"
            >
              <Ionicons name="school" size={18} color="#F2B632" />
              <Text className="ml-2.5 flex-1 pr-3 text-[15px] leading-[21px] font-sg-semibold text-[#F4EFE2]">
                {[t(courseLabel), branchLabel ? t(branchLabel) : null, t(stageLabel), profile?.stage === "completed" && hasCompanyTab ? (profile.experience ? `${t("Experience")}: ${experienceLabel(profile.experience, t)}` : t("Fresher")) : null].filter(Boolean).join(", ")}
              </Text>
              <Text className="text-[15px] font-sg-bold text-[#F2B632]">{t("Change")}</Text>
            </Pressable>
            {hasCompanyTab ? (
              <Tabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { value: "government", label: t("Government jobs"), icon: "business" },
                  { value: "company", label: t("Company jobs"), icon: "laptop" },
                ]}
              />
            ) : null}
          </>
        ) : null}
      </ScreenHeader>

      {!ready ? null : showForm ? (
        <ProfileForm
          initial={outdated ? null : profile}
          classValue={classValue}
          t={t}
          onSave={(next) => {
            saveProfile(next);
            setEditing(false);
          }}
        />
      ) : tab === "company" ? (
        <>
          <TechJobsList profile={profile} t={t} />
          {roles.length ? (
            <>
              <SectionTitle title={t("Roles to aim for")} hint={t("See the skills each role needs")} />
              <Sheet>
                {roles.map(({ job, result }) => (
                  <JobRow key={job.id} flat job={job} result={result} t={t} onPress={() => open(job)} />
                ))}
              </Sheet>
            </>
          ) : null}
        </>
      ) : (
        <>
          <ChipRow
            value={category}
            onChange={setCategory}
            options={[
              { value: null, label: t("All jobs"), count: countOpen(null) },
              ...JOB_CATEGORIES.filter((item) => item.id === category || countOpen(item.id)).map((item) => ({ value: item.id, label: t(item.label), count: countOpen(item.id) })),
            ]}
          />

          {myGoals.length && !category ? (
            <View className="mb-4">
              <SectionTitle title={t("My goals")} />
              {myGoals.map((exam) => (
                <GoalCard key={exam.id} exam={exam} goal={goals[exam.id]} profile={profile} t={t} onPress={() => openExam(exam)} />
              ))}
            </View>
          ) : null}

          {category ? null : <FollowedCountdowns navigation={navigation} stateBoard={stateBoard} />}

          {groups.map((group) => (
            <JobGroup key={`${group.title}-${category}`} title={group.title} rows={group.rows} onOpen={open} t={t} />
          ))}

          <Sheet className="mb-4 mt-2">
            <SheetRow icon="bookmark" title={t("Saved jobs")} onPress={() => navigation.navigate("SavedJobsScreen", { stateBoard })} />
            <SheetRow
              icon="school"
              title={t("All courses")}
              detail={t("ITI, Polytechnic, Degree, B.Sc and B.Tech branches")}
              onPress={() => {
                showAd();
                navigation.navigate("CoursesScreen", { stateBoard });
              }}
            />
          </Sheet>
        </>
      )}
    </CareerPage>
  );
}
