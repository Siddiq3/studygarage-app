import { buildNmmsUrl } from "../../utils/quizDataUrl.js";
import { shuffle } from "../jobs/mockTest.js";

// Paper files mirror the printed AP NMMS booklet (Dec 2025, V25-301):
//   parts:     [{ id: "I", minutes: 90, name: { en, te } }]                    Part I MAT, Part II SAT, own timers
//   sections:  [{ id, part: "I", name: { en, te }, directions?: { en, te } }]  booklet order, e.g. MAT blocks of 10, SAT subjects
//   questions: [{ id, section, topic, answer: 0-3, image?, imageRatio?, verification_status, en: { question, options }, te: {...} }]

export const SETS = ["A", "B", "C", "D"];
export const NMMS_LANGUAGES = [
  { key: "en", label: "English" },
  { key: "te", label: "తెలుగు" },
];
// NMMS qualifying rule: this share of marks in EACH part (32% for SC/ST).
export const QUALIFY_PERCENT = 40;

// Seeded, so every Set C on every phone has the same order, like a printed booklet.
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const fetchJson = (url) => fetch(url).then((response) => (response.ok ? response.json() : null));

export const loadNmmsIndex = () => fetchJson(buildNmmsUrl("index.json")).then((data) => data?.results || []);

// Live only when a person has checked every question and every question sits in a known section.
export const isPaperReady = (source) => {
  if (!source?.questions?.length || !source.parts?.length || !source.sections?.length) return false;
  const sections = new Set(source.sections.map((section) => section.id));
  return source.questions.every((q) => q.verification_status === "approved" && sections.has(q.section));
};

export const loadNmmsSource = (file) => fetchJson(buildNmmsUrl(file)).then((source) => (isPaperReady(source) ? source : null));

export const paperLanguages = (source) =>
  // Figure questions have no text, so a language counts when every question has its options in it.
  NMMS_LANGUAGES.filter(({ key }) => source.questions.every((q) => q[key]?.options?.length === 4) && source.sections.every((section) => section.name?.[key]));

const pick = (text, lang) => text?.[lang] ?? text?.en ?? "";

export const buildNmmsPaper = (source, set, lang) => {
  const random = seeded(SETS.indexOf(set) + 1);
  const questions = [];
  const sections = source.sections.map((section) => {
    const list = source.questions.filter((q) => q.section === section.id);
    const first = questions.length;
    // Sections keep booklet order; only the order inside a section changes between sets.
    (set === "A" ? list : shuffle(list, random)).forEach((q) =>
      questions.push({
        id: q.id,
        section: section.id,
        chapter: q.topic,
        question: q[lang].question,
        options: q[lang].options,
        answer: q[lang].options[q.answer],
        explanation: q[lang].explanation || "",
        // Booklet number, kept when a student takes one part alone (Part II still starts at 91).
        number: questions.length + 1,
        image: q.image ? buildNmmsUrl(q.image) : null,
        imageRatio: q.imageRatio || 1.6,
      })
    );
    return { id: section.id, part: section.part, name: pick(section.name, lang), directions: pick(section.directions, lang), first, from: first + 1, count: list.length };
  });
  const parts = source.parts.map((part) => {
    const own = sections.filter((section) => section.part === part.id);
    return { id: part.id, name: pick(part.name, lang), minutes: part.minutes, sections: own, first: own[0]?.first ?? 0, count: own.reduce((sum, section) => sum + section.count, 0) };
  });
  return { testId: source.id, title: source.title, marks: source.marks ?? 1, negative: source.negative ?? 0, parts, sections, questions };
};

// One part on its own ("Part II only"): positions restart at 0, booklet numbers stay 91–180.
export const onlyPart = (paper, partId) => {
  const part = paper.parts.find((item) => item.id === partId);
  const shift = (section) => ({ ...section, first: section.first - part.first });
  const sections = part.sections.map(shift);
  return { ...paper, parts: [{ ...part, first: 0, sections }], sections, questions: paper.questions.slice(part.first, part.first + part.count) };
};

// Score per part, each judged against the qualifying mark on its own, as NMMS does.
export const scoreParts = (paper, answers) =>
  paper.parts.map((part) => {
    let correct = 0;
    let wrong = 0;
    for (const q of paper.questions.slice(part.first, part.first + part.count)) {
      if (answers[q.id] == null) continue;
      if (answers[q.id] === q.answer) correct += 1;
      else wrong += 1;
    }
    const score = Math.round((correct * paper.marks - wrong * paper.negative) * 100) / 100;
    const max = part.count * paper.marks;
    return { id: part.id, name: part.name, score, max, qualified: score >= Math.ceil((max * QUALIFY_PERCENT) / 100) };
  });

const pad = (value) => String(value).padStart(2, "0");
export const localDay = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// opensOn ("YYYY-MM-DD") goes in index.json once the date is decided. Until then the card says "date coming soon".
export const testStatus = (test, today = localDay()) => {
  if (!test?.opensOn) return "soon";
  return test.opensOn > today ? "locked" : "open";
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const formatDay = (day) => {
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
};

// The "read before you start" guide: numbered steps, in one language at a time.
// Steps 3 and 6 also get a small picture on screen (a chosen answer, the colour legend).
export const guide = (lang, paper) => {
  const full = paper.questions.length;
  const hours = paper.parts.reduce((sum, part) => sum + part.minutes, 0) / 60;
  const part = paper.parts[0];
  const words = translator(lang);
  return [
    { icon: "list", title: words("g1Title"), body: words("g1Body", { full, hours, count: part.count, minutes: part.minutes }) },
    { icon: "timer-outline", title: words("g2Title"), body: words("g2Body", { minutes: part.minutes }) },
    { icon: "hand-left-outline", title: words("g3Title"), body: words("g3Body"), demo: "answer", after: words("g3After") },
    { icon: "swap-horizontal", title: words("g4Title"), body: words("g4Body") },
    { icon: "flag-outline", title: words("g5Title"), body: words("g5Body") },
    { icon: "color-palette-outline", title: words("g6Title"), body: "", demo: "legend" },
    { icon: "shapes-outline", title: words("g7Title"), body: words("g7Body") },
    { icon: "checkmark-done", title: words("g8Title"), body: words("g8Body") },
    { icon: "trophy-outline", title: words("g9Title"), body: words("g9Body") },
  ];
};

// Every word on the exam screens, so the whole exam stays in the language the student picked.
export const TEXT = {
  en: {
    title: "NMMS Grand Test",
    detailsTitle: "Student details",
    detailsBody: "Fill these in once before your first test.",
    fName: "Student name",
    fClass: "Class",
    fSchool: "School name",
    privacyNote: "These details stay on this phone only. They are not sent anywhere.",
    saveDetails: "Save and continue",
    errName: "Enter the student's name.",
    errClass: "Enter the class.",
    errSchool: "Enter the school name.",
    changeDetails: "Change",
    greeting: "{name}, read this before you start",
    greetingNoName: "Read this before you start",
    language: "Language",
    g1Title: "Choose your test",
    g1Body: "Below, choose the “Full test” ({full} questions, {hours} hours) or only Part I / Part II ({count} questions, {minutes} minutes). Then choose your booklet set A, B, C or D.",
    g2Title: "Timer ⏱",
    g2Body: "The clock at the top left shows the time left. In the last 5 minutes it turns red and blinks. Each part has its own {minutes}-minute timer, and the part submits itself when time runs out.",
    g3Title: "Choosing an answer 👆",
    g3Body: "Read the question and tap the box of the right answer once. It turns teal.",
    g3After: "To change it, tap another answer. To remove it, tap “Clear answer”.",
    g4Title: "Moving between questions",
    g4Body: "Use “Next” to go forward and “Previous” to go back. Tap the ▦ button at the top to see every question number and jump to any one. Use ◀ ▶ beside the section name to change section.",
    g5Title: "Mark for review ⚑",
    g5Body: "Not sure? Tap “⚑ Mark for review” and come back to it later. A marked question that has an answer still counts.",
    g6Title: "What the number box colours mean",
    g7Title: "Figure questions 🔷",
    g7Body: "Read the yellow directions box at the top of each section carefully. Tap a figure to see it bigger, then choose the answer from the boxes (1) to (4) below it.",
    g8Title: "Submitting ✓",
    g8Body: "When a part is done, tap “Submit part” at the top. It shows how many you have not answered — tap “Submit” to close the part. You cannot change it after that. In the full test, Part II starts after a short break.",
    g9Title: "Result and answers 🏆",
    g9Body: "You see your marks straight away: each part, whether you reached the qualifying marks, and every section. Tap “Mistakes only” to see the right answer for each wrong question (with the explanation when there is one). Take a screenshot and send it to your teacher.",
    tipsTitle: "Good tips 💡",
    tips: "• Every question is 1 mark and wrong answers lose nothing — so do not leave any question blank.\n• Do not get stuck on a hard question: mark it ⚑ and move on.\n• If the app closes by mistake, open the test again and tap “Continue”. The timer does not stop.",
    legendAnswered: "Answered",
    legendSeen: "Seen, not answered",
    legendReview: "Marked for review",
    legendNotSeen: "Not seen yet",
    demoChosen: "← chosen",
    choose: "Choose your test",
    modeFull: "Full test",
    modeFullInfo: "{count} questions · {hours} hours",
    modePartInfo: "{count} questions · {minutes} minutes",
    set: "Question booklet set",
    agree: "I have read all the instructions above",
    start: "Start {part}",
    resumeTitle: "You stopped in the middle of {part}",
    resumeBody: "Your answers are saved. The timer kept running while you were away.",
    resume: "Continue",
    startOver: "Start again",
    timeLeft: "Time left",
    submitPart: "Submit part",
    next: "Next",
    previous: "Previous",
    mark: "⚑ Mark for review",
    marked: "⚑ Marked",
    clear: "Clear answer",
    sectionInfo: "Q. {from}–{to} · {answered}/{count} answered",
    directions: "Directions",
    tapFigure: "Tap the figure to see it bigger",
    allQuestions: "All questions",
    answered: "Answered",
    notAnswered: "Not answered",
    notVisited: "Not visited",
    close: "Close",
    submitTitle: "Submit {part}?",
    submitLeft: "{count} questions are not answered. You cannot come back to this part.",
    submitAll: "You have answered every question. You cannot come back to this part.",
    keep: "Keep going",
    submit: "Submit",
    partDone: "{part} is over",
    breakBody: "In the exam hall there is a short break here. Take a breath and start the next part when you are ready. Its timer starts when you tap Start.",
    leaveTitle: "Leave the exam?",
    leaveBody: "Your answers are saved and the timer keeps running. Open the test again to continue.",
    stay: "Stay",
    leave: "Leave",
    resultTitle: "Your result",
    score: "Total score",
    qualified: "Qualified",
    notQualified: "Below qualifying marks",
    qualifyNote: "Qualifying marks: {percent}% in each part (32% for SC/ST).",
    Correct: "Correct",
    Wrong: "Wrong",
    Skipped: "Skipped",
    bySection: "By section",
    revise: "Revise these before the exam",
    topics: "Strong and weak topics",
    Strong: "Strong",
    Okay: "Okay",
    Weak: "Weak",
    "{correct} of {total} correct": "{correct} of {total} correct",
    answersTitle: "Answers",
    mistakesOnly: "Mistakes only",
    allAnswers: "All questions",
    noMistakes: "No mistakes. Well done!",
    yourAnswer: "Your answer",
    correctAnswer: "Correct answer",
    explanation: "Explanation",
    done: "Done",
    soonTitle: "This test is coming soon",
    soonBody: "We publish a test only after a person has checked every question.",
  },
  te: {
    title: "NMMS గ్రాండ్ టెస్ట్",
    detailsTitle: "విద్యార్థి వివరాలు",
    detailsBody: "మొదటి పరీక్షకు ముందు ఒక్కసారి ఈ వివరాలు నింపండి.",
    fName: "విద్యార్థి పేరు",
    fClass: "తరగతి",
    fSchool: "పాఠశాల పేరు",
    privacyNote: "ఈ వివరాలు ఈ ఫోన్‌లో మాత్రమే ఉంటాయి. ఎక్కడికీ పంపబడవు.",
    saveDetails: "సేవ్ చేసి కొనసాగించండి",
    errName: "విద్యార్థి పేరు రాయండి.",
    errClass: "తరగతి రాయండి.",
    errSchool: "పాఠశాల పేరు రాయండి.",
    changeDetails: "మార్చు",
    greeting: "{name} గారు, పరీక్ష ప్రారంభించే ముందు చదవండి",
    greetingNoName: "పరీక్ష ప్రారంభించే ముందు చదవండి",
    language: "భాష",
    g1Title: "పరీక్ష ఎంపిక",
    g1Body: "కింద “పూర్తి పరీక్ష” ({full} ప్రశ్నలు, {hours} గంటలు) లేదా Part I / Part II మాత్రమే ({count} ప్రశ్నలు, {minutes} నిమిషాలు) ఎంచుకోండి. తర్వాత ప్రశ్నాపత్రం సెట్ A, B, C లేదా D ఎంచుకోండి.",
    g2Title: "సమయం (Timer) ⏱",
    g2Body: "పైన ఎడమవైపు గడియారం మిగిలిన సమయాన్ని చూపుతుంది. చివరి 5 నిమిషాల్లో అది ఎరుపు రంగులో మెరుస్తుంది. ప్రతి భాగానికి వేరే {minutes} నిమిషాల టైమర్ ఉంటుంది; సమయం ముగియగానే ఆ భాగం స్వయంగా సమర్పించబడుతుంది.",
    g3Title: "సమాధానం ఎంచుకోవడం 👆",
    g3Body: "ప్రశ్న చదివి సరైన సమాధానం పెట్టెపై ఒకసారి నొక్కండి. అది ఆకుపచ్చ-నీలం (teal) రంగులోకి మారుతుంది.",
    g3After: "మార్చాలంటే మరో సమాధానంపై నొక్కండి. తీసివేయాలంటే “తుడిచివేయి” నొక్కండి.",
    g4Title: "ప్రశ్నల మధ్య కదలడం",
    g4Body: "“తరువాత” తో ముందుకు, “వెనుకకు” తో వెనక్కి వెళ్ళండి. పైన ఉన్న ▦ బటన్ నొక్కితే అన్ని ప్రశ్నల సంఖ్య పెట్టెలు కనిపిస్తాయి — ఏ ప్రశ్నకైనా నేరుగా వెళ్ళవచ్చు. విభాగం పేరు పక్కన ఉన్న ◀ ▶ తో విభాగం మార్చవచ్చు.",
    g5Title: "సమీక్షకు గుర్తించడం ⚑",
    g5Body: "అనుమానం ఉన్న ప్రశ్నకు “⚑ సమీక్షకు గుర్తించు” నొక్కండి. చివర్లో వాటిని మళ్ళీ చూసుకోవచ్చు. గుర్తించిన ప్రశ్నకు జవాబు ఇచ్చి ఉంటే అది కూడా లెక్కలోకి వస్తుంది.",
    g6Title: "సంఖ్య పెట్టెల రంగుల అర్థం",
    g7Title: "పటాల (బొమ్మల) ప్రశ్నలు 🔷",
    g7Body: "ప్రతి విభాగం పైన ఉన్న పసుపు సూచనల పెట్టె జాగ్రత్తగా చదవండి. బొమ్మను పెద్దగా చూడాలంటే దానిపై నొక్కండి; సమాధానాన్ని కింద ఉన్న (1)–(4) పెట్టెల్లో ఎంచుకోండి.",
    g8Title: "సమర్పించడం ✓",
    g8Body: "ఒక భాగం పూర్తయ్యాక పైన ఉన్న “భాగం సమర్పించు” బటన్ నొక్కండి. ఎన్ని జవాబు ఇవ్వలేదో చూపిస్తుంది — “సమర్పించు” నొక్కితే ఆ భాగం ముగుస్తుంది. సమర్పించిన తర్వాత మార్చలేరు. పూర్తి పరీక్షలో Part I తర్వాత చిన్న విరామం, తర్వాత Part II.",
    g9Title: "ఫలితం & వివరణలు 🏆",
    g9Body: "వెంటనే మీ మార్కులు, భాగాల వారీ అర్హత, విభాగాల వారీ మార్కులు కనిపిస్తాయి. “తప్పులు మాత్రమే” బటన్ నొక్కి ప్రతి తప్పు ప్రశ్నకు సరైన సమాధానం (వివరణ ఉంటే అది కూడా) చదవండి. ఫలితం స్క్రీన్‌షాట్ తీసి ఉపాధ్యాయులకు పంపండి.",
    tipsTitle: "మంచి చిట్కాలు 💡",
    tips: "• ప్రతి ప్రశ్నకు 1 మార్కు; తప్పుకు మార్కులు తగ్గవు — కాబట్టి ఏ ప్రశ్నా వదలవద్దు.\n• కష్టమైన ప్రశ్న దగ్గర ఆగకుండా ⚑ గుర్తించి ముందుకు వెళ్ళండి.\n• యాప్ పొరపాటున మూసుకుపోయినా, ఈ పరీక్షను మళ్ళీ తెరిస్తే “కొనసాగించండి” బటన్ వస్తుంది. టైమర్ మాత్రం ఆగదు.",
    legendAnswered: "జవాబు ఇచ్చారు",
    legendSeen: "చూశారు, జవాబు ఇవ్వలేదు",
    legendReview: "సమీక్షకు",
    legendNotSeen: "ఇంకా చూడలేదు",
    demoChosen: "← ఎంచుకున్నది",
    choose: "పరీక్ష ఎంపిక",
    modeFull: "పూర్తి పరీక్ష",
    modeFullInfo: "{count} ప్రశ్నలు · {hours} గంటలు",
    modePartInfo: "{count} ప్రశ్నలు · {minutes} నిమిషాలు",
    set: "ప్రశ్నాపత్రం సెట్",
    agree: "నేను పై సూచనలన్నీ చదివాను",
    start: "{part} ప్రారంభించండి",
    resumeTitle: "మీరు {part} మధ్యలో ఆపారు",
    resumeBody: "మీ సమాధానాలు సేవ్ అయ్యాయి. మీరు బయట ఉన్నప్పుడు కూడా టైమర్ నడుస్తూనే ఉంది.",
    resume: "కొనసాగించండి",
    startOver: "మళ్ళీ మొదటి నుండి",
    timeLeft: "మిగిలిన సమయం",
    submitPart: "భాగం సమర్పించు",
    next: "తరువాత",
    previous: "వెనుకకు",
    mark: "⚑ సమీక్షకు గుర్తించు",
    marked: "⚑ గుర్తించారు",
    clear: "తుడిచివేయి",
    sectionInfo: "ప్ర. {from}–{to} · {answered}/{count} జవాబులు",
    directions: "సూచనలు",
    tapFigure: "బొమ్మను పెద్దగా చూడటానికి నొక్కండి",
    allQuestions: "అన్ని ప్రశ్నలు",
    answered: "జవాబు ఇచ్చారు",
    notAnswered: "జవాబు ఇవ్వలేదు",
    notVisited: "ఇంకా చూడలేదు",
    close: "మూసివేయి",
    submitTitle: "{part} సమర్పించాలా?",
    submitLeft: "{count} ప్రశ్నలకు జవాబు ఇవ్వలేదు. ఈ భాగానికి మళ్ళీ రాలేరు.",
    submitAll: "అన్ని ప్రశ్నలకు జవాబు ఇచ్చారు. ఈ భాగానికి మళ్ళీ రాలేరు.",
    keep: "కొనసాగించు",
    submit: "సమర్పించు",
    partDone: "{part} ముగిసింది",
    breakBody: "పరీక్ష హాల్లో ఇక్కడ చిన్న విరామం ఉంటుంది. కాస్త విశ్రాంతి తీసుకుని, సిద్ధంగా ఉన్నప్పుడు తదుపరి భాగం ప్రారంభించండి. ప్రారంభించండి నొక్కగానే దాని టైమర్ మొదలవుతుంది.",
    leaveTitle: "పరీక్ష నుండి బయటకు వెళ్ళాలా?",
    leaveBody: "మీ సమాధానాలు సేవ్ అవుతాయి, టైమర్ నడుస్తూనే ఉంటుంది. కొనసాగించడానికి ఈ పరీక్షను మళ్ళీ తెరవండి.",
    stay: "ఉండు",
    leave: "వెళ్ళు",
    resultTitle: "మీ ఫలితం",
    score: "మొత్తం స్కోరు",
    qualified: "అర్హత సాధించారు",
    notQualified: "అర్హత మార్కుల కంటే తక్కువ",
    qualifyNote: "అర్హత మార్కులు: ప్రతి భాగంలో {percent}% (SC/ST కి 32%).",
    Correct: "సరైనవి",
    Wrong: "తప్పులు",
    Skipped: "వదిలినవి",
    bySection: "విభాగాల వారీగా",
    revise: "పరీక్షకు ముందు వీటిని మళ్లీ చదవండి",
    topics: "బలమైన మరియు బలహీనమైన అంశాలు",
    Strong: "బలం",
    Okay: "పర్వాలేదు",
    Weak: "బలహీనం",
    "{correct} of {total} correct": "{total} లో {correct} సరైనవి",
    answersTitle: "జవాబులు",
    mistakesOnly: "తప్పులు మాత్రమే",
    allAnswers: "అన్ని ప్రశ్నలు",
    noMistakes: "ఒక్క తప్పు కూడా లేదు. శభాష్!",
    yourAnswer: "మీ జవాబు",
    correctAnswer: "సరైన జవాబు",
    explanation: "వివరణ",
    done: "పూర్తయింది",
    soonTitle: "ఈ పరీక్ష త్వరలో వస్తుంది",
    soonBody: "ప్రతి ప్రశ్నను ఒక వ్యక్తి సరిచూసిన తర్వాతే పరీక్షను ప్రచురిస్తాం.",
  },
};

export const translator = (lang) => (key, vars) => {
  const template = TEXT[lang]?.[key] ?? TEXT.en[key] ?? key;
  return vars ? template.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "") : template;
};
