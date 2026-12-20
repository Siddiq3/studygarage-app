// "Where to start" plans for job paths. jobId matches JOBS in jobsCatalog.js.
// Patterns name their source. Review each plan when a new notification comes out.
export const PREP_CHECKED = "20 Dec 2026";

export const PREP_PLANS = [
  {
    "jobId": "ssc-cgl",
    "examId": "ssc-cgl",
    "name": "SSC CGL",
    "level": "Any degree",
    "intro": "Central government jobs such as Inspector, Assistant Section Officer and Auditor.",
    "pattern": [
      {
        "stage": "Tier 1",
        "rows": [
          "Reasoning: 25 questions, 50 marks",
          "General Awareness: 25 questions, 50 marks",
          "Quantitative Aptitude: 25 questions, 50 marks",
          "English: 25 questions, 50 marks"
        ],
        "time": "1 hour",
        "negative": "0.50 marks for each wrong answer"
      },
      {
        "stage": "Tier 2",
        "rows": [
          "Maths, Reasoning, English, General Awareness, Computer Knowledge and a Data Entry Speed Test"
        ],
        "time": "About 2.5 hours",
        "negative": "1 mark for each wrong answer"
      }
    ],
    "source": {
      "url": "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2025.pdf",
      "label": "SSC CGL notice",
      "official": true,
      "note": "Same pattern as the app's SSC CGL page, which was checked against this notice on 2 Nov 2026."
    },
    "firstSteps": [
      "Learn the Tier 1 pattern: 4 sections, 25 questions each, 1 hour.",
      "Start Maths with percentage, ratio and averages, because many later chapters use them.",
      "Do one topic quiz every day and read every explanation, even for right answers."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Maths basics and easy reasoning",
        "daily": [
          "45 min: one Maths topic from NCERT or SATHEE",
          "30 min: one Reasoning topic",
          "15 min: 10 English words with meanings"
        ],
        "quiz": [
          "Number system",
          "Percentage",
          "Analogies",
          "Classification (odd one out)"
        ]
      },
      {
        "week": 2,
        "focus": "Commercial maths and coding",
        "daily": [
          "45 min: ratio, averages and profit",
          "30 min: series and coding",
          "15 min: one page of a newspaper or PIB"
        ],
        "quiz": [
          "Ratio and proportion",
          "Averages",
          "Profit, loss and discount",
          "Number and letter series",
          "Coding and decoding"
        ]
      },
      {
        "week": 3,
        "focus": "English grammar and static GK",
        "daily": [
          "40 min: grammar rules with error spotting",
          "30 min: Polity and History notes",
          "20 min: mixed Maths practice"
        ],
        "quiz": [
          "Spotting errors",
          "Synonyms and antonyms",
          "Indian polity",
          "Indian history"
        ]
      },
      {
        "week": 4,
        "focus": "Speed topics and the first mock",
        "daily": [
          "40 min: time and work, time and distance",
          "30 min: syllogism and blood relations",
          "20 min: revise weak topics from your quiz scores"
        ],
        "quiz": [
          "Time and work",
          "Time, speed and distance",
          "Syllogism",
          "Blood relations"
        ],
        "mock": "Take the full Tier 1 mock test at the end of the week."
      }
    ],
    "resources": [
      {
        "name": "SATHEE SSC by IIT Kanpur (free)",
        "url": "https://sathee.iitk.ac.in/sathee-ssc/ssc-exams",
        "what": "Free government-backed lessons and practice for SSC exams."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in",
        "what": "Official government news, for current affairs."
      },
      {
        "name": "SSC official site",
        "url": "https://ssc.gov.in",
        "what": "Notices, exam calendar and answer keys."
      }
    ],
    "tip": "A right answer gives 2 marks and a wrong one takes away 0.5, so answer when you can rule out at least one option."
  },
  {
    "jobId": "ibps-po",
    "examId": "ibps-po",
    "name": "Bank PO (IBPS PO)",
    "level": "Any degree, already graduated when you register",
    "intro": "Officer jobs in public sector banks.",
    "pattern": [
      {
        "stage": "Preliminary",
        "rows": [
          "English Language: 30 questions, 30 marks, 20 minutes",
          "Quantitative Aptitude: 35 questions, 30 marks, 20 minutes",
          "Reasoning Ability: 35 questions, 40 marks, 20 minutes"
        ],
        "time": "60 minutes, each section timed",
        "negative": "0.25 of the question's marks for each wrong answer"
      },
      {
        "stage": "Main",
        "rows": [
          "Reasoning, Banking Awareness, English, Data Analysis, and a descriptive paper"
        ],
        "time": "3 hours 10 minutes"
      },
      {
        "stage": "Interview",
        "rows": [
          "100 marks"
        ]
      }
    ],
    "source": {
      "url": "https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf",
      "label": "IBPS CRP PO/MT-XVI notification",
      "official": true,
      "note": "Same pattern as the app's IBPS PO page, which was checked against this notice on 2 Nov 2026."
    },
    "firstSteps": [
      "Each Prelims section has its own 20-minute clock, so speed in every section matters.",
      "Begin with percentage, ratio and averages: data interpretation is built on them.",
      "Read banking news for 15 minutes a day from the start, for the Main exam."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Number skills and reasoning basics",
        "daily": [
          "45 min: percentage and ratio",
          "30 min: order, ranking and direction",
          "15 min: banking terms on the RBI site"
        ],
        "quiz": [
          "Percentage",
          "Ratio and proportion",
          "Order and ranking",
          "Direction sense"
        ]
      },
      {
        "week": 2,
        "focus": "Arithmetic and puzzles",
        "daily": [
          "45 min: profit, interest, averages",
          "30 min: blood relations and syllogism",
          "15 min: English reading"
        ],
        "quiz": [
          "Profit, loss and discount",
          "Simple and compound interest",
          "Averages",
          "Blood relations",
          "Syllogism"
        ]
      },
      {
        "week": 3,
        "focus": "English and speed maths",
        "daily": [
          "40 min: error spotting and fill in the blanks",
          "35 min: time and work, time and distance",
          "15 min: banking news"
        ],
        "quiz": [
          "Spotting errors",
          "Fill in the blanks",
          "Time and work",
          "Time, speed and distance"
        ]
      },
      {
        "week": 4,
        "focus": "Timed practice",
        "daily": [
          "Do each topic quiz against a 20-minute clock",
          "Note the topics where you are slow",
          "15 min: economy basics"
        ],
        "quiz": [
          "Coding and decoding",
          "Idioms and phrases",
          "Economy and banking basics"
        ]
      }
    ],
    "resources": [
      {
        "name": "IBPS official site",
        "url": "https://www.ibps.in",
        "what": "Notifications and exam dates for bank exams."
      },
      {
        "name": "Reserve Bank of India",
        "url": "https://www.rbi.org.in",
        "what": "Policy rates and banking terms, for banking awareness."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in",
        "what": "Official government news, for current affairs."
      }
    ],
    "tip": "SBI PO has a similar three-section Prelims, so this plan also helps there. Check SBI's own notice."
  },
  {
    "jobId": "ibps-clerk",
    "name": "Bank Clerk (IBPS Clerk)",
    "level": "Any degree",
    "intro": "Clerk jobs in public sector banks, in the state you apply for.",
    "pattern": [
      {
        "stage": "Preliminary",
        "rows": [
          "English Language: 30 questions, 30 marks, 20 minutes",
          "Numerical Ability: 35 questions, 35 marks, 20 minutes",
          "Reasoning Ability: 35 questions, 35 marks, 20 minutes"
        ],
        "time": "60 minutes",
        "negative": "0.25 of the question's marks for each wrong answer"
      },
      {
        "stage": "Main",
        "rows": [
          "General/Financial Awareness: 40 questions, 50 marks, 20 minutes",
          "General English: 40 questions, 40 marks, 35 minutes",
          "Reasoning Ability: 40 questions, 60 marks, 35 minutes",
          "Quantitative Aptitude: 40 questions, 50 marks, 35 minutes"
        ],
        "time": "125 minutes"
      },
      {
        "stage": "Language test",
        "rows": [
          "You must know the local language of the state you apply for. A 10th certificate with that language exempts you."
        ]
      }
    ],
    "source": {
      "url": "https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf",
      "label": "IBPS CRP CSA-XVI notification",
      "official": true,
      "note": "Read on 20 Dec 2026."
    },
    "firstSteps": [
      "You must clear a cut-off in each Prelims section, so don't skip any section.",
      "Start with simplification-style maths: percentage, ratio and averages.",
      "Only the Main exam counts for the final list, so build General Awareness early."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Fast calculation",
        "daily": [
          "45 min: number system and percentage",
          "30 min: series and coding",
          "15 min: English words"
        ],
        "quiz": [
          "Number system",
          "Percentage",
          "Number and letter series",
          "Coding and decoding"
        ]
      },
      {
        "week": 2,
        "focus": "Arithmetic and reasoning",
        "daily": [
          "45 min: averages, ratio, profit",
          "30 min: direction and ranking",
          "15 min: banking news"
        ],
        "quiz": [
          "Averages",
          "Ratio and proportion",
          "Profit, loss and discount",
          "Direction sense",
          "Order and ranking"
        ]
      },
      {
        "week": 3,
        "focus": "English",
        "daily": [
          "40 min: error spotting and fill in the blanks",
          "30 min: synonyms and idioms",
          "20 min: maths revision"
        ],
        "quiz": [
          "Spotting errors",
          "Fill in the blanks",
          "Synonyms and antonyms",
          "Idioms and phrases"
        ]
      },
      {
        "week": 4,
        "focus": "Awareness and timed practice",
        "daily": [
          "30 min: economy and banking basics",
          "40 min: timed topic quizzes",
          "20 min: weak topics"
        ],
        "quiz": [
          "Economy and banking basics",
          "Simple and compound interest",
          "Syllogism"
        ]
      }
    ],
    "resources": [
      {
        "name": "IBPS official site",
        "url": "https://www.ibps.in",
        "what": "Notifications and exam dates for bank exams."
      },
      {
        "name": "Reserve Bank of India",
        "url": "https://www.rbi.org.in",
        "what": "Policy rates and banking terms, for banking awareness."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in",
        "what": "Official government news, for current affairs."
      }
    ],
    "tip": "SBI Clerk is a separate exam with its own notice. Most of the same topics apply."
  },
  {
    "jobId": "rrb-ntpc-graduate",
    "examId": "rrb-ntpc-graduate",
    "name": "RRB NTPC (graduate posts)",
    "level": "Any degree",
    "intro": "Railway jobs such as Station Master, Goods Guard and Senior Clerk.",
    "pattern": [
      {
        "stage": "1st Stage CBT",
        "rows": [
          "General Awareness: 40 questions",
          "Mathematics: 30 questions",
          "General Intelligence and Reasoning: 30 questions"
        ],
        "time": "90 minutes, 1 mark each",
        "negative": "One third of a mark for each wrong answer"
      },
      {
        "stage": "2nd Stage CBT",
        "rows": [
          "General Awareness: 50 questions",
          "Mathematics: 35 questions",
          "General Intelligence and Reasoning: 35 questions"
        ],
        "time": "90 minutes",
        "negative": "One third of a mark for each wrong answer"
      },
      {
        "stage": "Skill tests",
        "rows": [
          "Typing test for clerk-typist posts (30 words a minute in English)",
          "Aptitude test (CBAT) for Station Master"
        ]
      }
    ],
    "source": {
      "url": "https://rrbahmedabad.gov.in/wp-content/uploads/2024/09/CEN-05-2024-NTPC-Graduate_a11y.pdf",
      "label": "RRB CEN 05/2024 (NTPC Graduate)",
      "official": true,
      "note": "Read on 20 Dec 2026 from RRB Ahmedabad's copy. The next notice may change it."
    },
    "firstSteps": [
      "General Awareness is 40 of 100 marks, the biggest section, so give it a daily slot.",
      "Maths stays at a 10th-class level: start with NCERT Class 9 and 10.",
      "Get a feel for railway questions with SATHEE Railway's free practice."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Maths basics and static GK",
        "daily": [
          "40 min: number system and percentage",
          "30 min: Polity",
          "20 min: analogy and classification"
        ],
        "quiz": [
          "Number system",
          "Percentage",
          "Indian polity",
          "Analogies",
          "Classification (odd one out)"
        ]
      },
      {
        "week": 2,
        "focus": "Arithmetic and geography",
        "daily": [
          "40 min: ratio, averages, interest",
          "30 min: Geography",
          "20 min: series and coding"
        ],
        "quiz": [
          "Ratio and proportion",
          "Averages",
          "Simple and compound interest",
          "Indian geography",
          "Number and letter series"
        ]
      },
      {
        "week": 3,
        "focus": "History and science",
        "daily": [
          "40 min: time and work, profit and loss",
          "30 min: History and General Science",
          "20 min: blood relations and syllogism"
        ],
        "quiz": [
          "Time and work",
          "Profit, loss and discount",
          "Indian history",
          "General science",
          "Syllogism"
        ]
      },
      {
        "week": 4,
        "focus": "Economy and full practice",
        "daily": [
          "30 min: economy basics and current affairs",
          "40 min: time and distance, direction",
          "20 min: revise weak topics"
        ],
        "quiz": [
          "Economy and banking basics",
          "Time, speed and distance",
          "Direction sense",
          "Coding and decoding"
        ]
      }
    ],
    "resources": [
      {
        "name": "SATHEE Railway by IIT Kanpur (free)",
        "url": "https://rrb.iitk.ac.in/sathee-railway-exams/rrb-exams/rrb-ntpc/rrb-details/exam-pattern",
        "what": "Free lessons and practice for RRB exams."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in",
        "what": "Official government news, for current affairs."
      },
      {
        "name": "RRB official site",
        "url": "https://rrb.indianrailways.gov.in/",
        "what": "Links to every regional RRB and their notices."
      }
    ],
    "tip": "A wrong answer takes away a third of a mark, so a blind guess gains nothing on average. Guess only when you can rule out an option."
  },
  {
    "jobId": "ssc-je",
    "examId": "ssc-je",
    "name": "SSC JE (B.Tech Civil, Mechanical, Electrical)",
    "level": "B.Tech in Civil, Mechanical, Electrical or EEE",
    "intro": "Junior Engineer jobs in central government departments.",
    "pattern": [
      {
        "stage": "Paper 1",
        "rows": [
          "General Intelligence and Reasoning: 50 questions, 50 marks",
          "General Awareness: 50 questions, 50 marks",
          "General Engineering for your branch: 100 questions, 100 marks"
        ],
        "time": "2 hours",
        "negative": "0.25 marks for each wrong answer"
      },
      {
        "stage": "Paper 2",
        "rows": [
          "General Engineering for your branch: 100 questions, 300 marks"
        ],
        "time": "2 hours",
        "negative": "1 mark for each wrong answer"
      }
    ],
    "source": {
      "url": "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_je_2026.pdf",
      "label": "SSC JE notice",
      "official": true,
      "note": "Same pattern as the app's SSC JE page, which was checked against this notice on 2 Nov 2026."
    },
    "firstSteps": [
      "Half of Paper 1 and all of Paper 2 is your branch, so start with core subjects.",
      "Use NPTEL or SWAYAM lectures for subjects you found hard in college.",
      "Keep 30 minutes a day for reasoning and GK: they are quick marks."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Branch core, part 1",
        "daily": [
          "60 min: your branch's first two syllabus subjects",
          "30 min: analogy and series"
        ],
        "quiz": [
          "Analogies",
          "Number and letter series",
          "Classification (odd one out)"
        ]
      },
      {
        "week": 2,
        "focus": "Branch core, part 2",
        "daily": [
          "60 min: next two branch subjects",
          "30 min: Polity and Geography"
        ],
        "quiz": [
          "Indian polity",
          "Indian geography",
          "Coding and decoding"
        ]
      },
      {
        "week": 3,
        "focus": "Formulas and GK",
        "daily": [
          "60 min: formula sheet for your branch",
          "30 min: History and Science"
        ],
        "quiz": [
          "Indian history",
          "General science",
          "Direction sense"
        ]
      },
      {
        "week": 4,
        "focus": "Previous papers",
        "daily": [
          "60 min: past SSC JE questions from the SSC answer keys",
          "30 min: syllogism and blood relations"
        ],
        "quiz": [
          "Syllogism",
          "Blood relations",
          "Economy and banking basics"
        ]
      }
    ],
    "resources": [
      {
        "name": "SWAYAM (free courses)",
        "url": "https://swayam.gov.in",
        "what": "Free government courses, including DBMS, OS and networks."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "SATHEE SSC by IIT Kanpur (free)",
        "url": "https://sathee.iitk.ac.in/sathee-ssc/ssc-exams",
        "what": "Free government-backed lessons and practice for SSC exams."
      },
      {
        "name": "SSC official site",
        "url": "https://ssc.gov.in",
        "what": "Notices, exam calendar and answer keys."
      }
    ],
    "tip": "Branch questions are not in the topic quiz yet. Reasoning and General Awareness are."
  },
  {
    "jobId": "appsc-group2",
    "name": "APPSC Group 2",
    "level": "Any degree",
    "states": [
      "Andhra Pradesh"
    ],
    "intro": "Andhra Pradesh state government posts, executive and non-executive.",
    "pattern": [
      {
        "stage": "Screening test and Main exam",
        "rows": [
          "Objective papers on general studies, mental ability, AP history and culture, the Indian Constitution, and the Indian and AP economy. Check the official scheme for the current notification."
        ],
        "negative": "One third of a question's marks for each wrong answer"
      }
    ],
    "source": {
      "url": "https://portal-psc.ap.gov.in/HomePages/GroupsSyllabus",
      "label": "APPSC syllabus page",
      "official": true,
      "note": "I could not open the official scheme. Only the negative marking is confirmed, from Notification 11/2023. Confirm the paper list before publishing."
    },
    "firstSteps": [
      "Download the latest Group 2 syllabus from the APPSC site.",
      "Read AP history and the Indian Constitution first: they appear in both stages.",
      "Solve the old question papers on the APPSC site to see the level."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Indian Constitution",
        "daily": [
          "45 min: Polity notes",
          "30 min: mental ability",
          "15 min: AP news"
        ],
        "quiz": [
          "Indian polity",
          "Number and letter series",
          "Analogies"
        ]
      },
      {
        "week": 2,
        "focus": "History and AP culture",
        "daily": [
          "45 min: Indian and AP history",
          "30 min: percentage and averages",
          "15 min: AP news"
        ],
        "quiz": [
          "Indian history",
          "Percentage",
          "Averages"
        ]
      },
      {
        "week": 3,
        "focus": "Economy",
        "daily": [
          "45 min: Indian and AP economy",
          "30 min: reasoning",
          "15 min: current affairs"
        ],
        "quiz": [
          "Economy and banking basics",
          "Syllogism",
          "Blood relations"
        ]
      },
      {
        "week": 4,
        "focus": "Geography, science and old papers",
        "daily": [
          "45 min: Geography and science",
          "45 min: one old APPSC paper"
        ],
        "quiz": [
          "Indian geography",
          "General science",
          "Direction sense"
        ]
      }
    ],
    "resources": [
      {
        "name": "APPSC syllabus page",
        "url": "https://portal-psc.ap.gov.in/HomePages/GroupsSyllabus",
        "what": "Official Group 2 syllabus PDFs."
      },
      {
        "name": "APPSC old question papers",
        "url": "https://portal-psc.ap.gov.in/HomePages/QuestionPapersofVariousNotifications.aspx",
        "what": "Past Group 2 papers, the best guide to what is asked."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in",
        "what": "Official government news, for current affairs."
      }
    ],
    "tip": "Study in the language you will write the exam in, and check the language options in the notification."
  },
  {
    "jobId": "tgpsc-group2",
    "name": "TGPSC Group 2",
    "level": "Any degree",
    "states": [
      "Telangana"
    ],
    "intro": "Telangana state government posts.",
    "pattern": [
      {
        "stage": "Written exam (objective)",
        "rows": [
          "Paper I, General Studies and General Abilities: 150 questions, 150 marks",
          "Paper II, History, Polity and Society: 150 questions, 150 marks",
          "Paper III, Economy and Development: 150 questions, 150 marks",
          "Paper IV, Telangana Movement and State Formation: 150 questions, 150 marks"
        ],
        "time": "2.5 hours each paper"
      }
    ],
    "source": {
      "url": "https://studycafe.in/wp-content/uploads/2022/12/TSPSC-Recruitment-2022-8.pdf",
      "label": "Notification 28/2022 (copy)",
      "official": false,
      "note": "Read from a copy of the official notification on a news site, because the TGPSC site could not be opened from here. Check the next notification."
    },
    "firstSteps": [
      "There are four papers of 150 marks each, all objective.",
      "Start with Paper II and the Telangana movement: they are the most specific to this exam.",
      "Old papers on the TGPSC site show the level."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Polity and society",
        "daily": [
          "45 min: Indian Constitution",
          "30 min: Telangana society and culture",
          "15 min: news"
        ],
        "quiz": [
          "Indian polity",
          "Analogies"
        ]
      },
      {
        "week": 2,
        "focus": "History and the Telangana movement",
        "daily": [
          "45 min: Indian history",
          "45 min: Telangana movement"
        ],
        "quiz": [
          "Indian history",
          "Classification (odd one out)"
        ]
      },
      {
        "week": 3,
        "focus": "Economy and development",
        "daily": [
          "45 min: Indian and Telangana economy",
          "30 min: mental ability",
          "15 min: news"
        ],
        "quiz": [
          "Economy and banking basics",
          "Percentage",
          "Number and letter series"
        ]
      },
      {
        "week": 4,
        "focus": "General studies and abilities",
        "daily": [
          "45 min: Geography and science",
          "45 min: mental ability practice"
        ],
        "quiz": [
          "Indian geography",
          "General science",
          "Syllogism",
          "Direction sense"
        ]
      }
    ],
    "resources": [
      {
        "name": "TGPSC official site",
        "url": "https://websitenew.tgpsc.gov.in",
        "what": "Notifications, syllabus and old papers."
      },
      {
        "name": "NCERT textbooks (free PDFs)",
        "url": "https://ncert.nic.in/textbook.php",
        "what": "Class 6 to 10 Maths for basics, and History, Geography and Polity books for general awareness."
      },
      {
        "name": "Press Information Bureau",
        "url": "https://pib.gov.in",
        "what": "Official government news, for current affairs."
      }
    ],
    "tip": "The exam is held in English, Telugu and Urdu."
  },
  {
    "jobId": "software-dev",
    "name": "IT jobs and campus placements",
    "level": "B.Tech, BCA or B.Sc Computer Science",
    "intro": "Software developer, tester and analyst jobs at IT companies.",
    "pattern": [
      {
        "stage": "Most company tests",
        "rows": [
          "Aptitude: maths and reasoning",
          "Verbal: English",
          "Coding: one or two programs",
          "Technical interview on your projects and core subjects"
        ]
      }
    ],
    "source": {
      "url": null,
      "label": "No single official pattern",
      "official": false,
      "note": "Each company sets its own test. Check the company's careers page."
    },
    "firstSteps": [
      "Pick one language, C, Java or Python, and code every day.",
      "Learn arrays, strings, stacks and queues before anything else.",
      "Build one small project you can explain in an interview."
    ],
    "weeks": [
      {
        "week": 1,
        "focus": "Programming basics",
        "daily": [
          "60 min: loops, functions, arrays in one language",
          "30 min: percentage and ratio"
        ],
        "quiz": [
          "C programming",
          "Percentage",
          "Ratio and proportion"
        ]
      },
      {
        "week": 2,
        "focus": "Data structures",
        "daily": [
          "60 min: stacks, queues, linked lists (NPTEL course)",
          "30 min: series and coding-decoding"
        ],
        "quiz": [
          "Data structures",
          "Number and letter series",
          "Coding and decoding"
        ]
      },
      {
        "week": 3,
        "focus": "Core subjects",
        "daily": [
          "45 min: DBMS and SQL",
          "30 min: OOP",
          "15 min: English"
        ],
        "quiz": [
          "DBMS and SQL",
          "Object-oriented programming",
          "Spotting errors"
        ]
      },
      {
        "week": 4,
        "focus": "OS, networks and a project",
        "daily": [
          "40 min: operating systems and networks",
          "50 min: build or polish your project"
        ],
        "quiz": [
          "Operating systems",
          "Computer networks",
          "Time and work"
        ]
      }
    ],
    "resources": [
      {
        "name": "NPTEL: Programming, Data Structures and Algorithms using C (free)",
        "url": "https://nptel.ac.in/courses/106106127/",
        "what": "IIT Madras video course for coding and data structures."
      },
      {
        "name": "SWAYAM (free courses)",
        "url": "https://swayam.gov.in",
        "what": "Free government courses, including DBMS, OS and networks."
      }
    ],
    "tip": "Companies look at projects as much as marks. Put your project on GitHub."
  }
];

export const prepPlanFor = (jobId) => PREP_PLANS.find((plan) => plan.jobId === jobId);
