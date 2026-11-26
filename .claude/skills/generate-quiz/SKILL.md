---
name: generate-quiz
description: Drafts original topic-wise practice questions for one exam, subject and topic into content/jobs-bank, has a separate agent solve each one blind, runs bank_tool.py validate and exports a review sheet. Never approves or publishes. Use when asked to generate quiz questions, add questions to the jobs bank, or fill a topic.
---

# Generate quiz questions

Students learn from these answers. A missing question is acceptable; a wrong answer key is not. When unsure, leave the question out and report it.

## Rules
1. **The manifest decides what exists.** Exam, subject, topic and `syllabus_ref` come only from `content/jobs-bank/manifest.json`. If the exam has `syllabus_unverified`, or the topic is not listed, stop and report. Never add to the manifest yourself.
2. **Original questions only.** Never copy, recall or imitate a real paper, and never write "previous year", "asked in" or similar. `origin` is always `"original, AI-drafted practice question"`.
3. **Every question starts as `draft`.** Never set `approved` or `rejected`, and never fill `reviewed_by`. Only `bank_tool.py import-review` does that, with a person's name.
4. **Never run `bank_tool.py publish`.** Publishing is a person's step after review.
5. **No facts you cannot prove.** General Awareness and other fact questions need an official or NCERT source, named in the explanation. No source, no question. No current affairs at all, since they go stale.
6. **One right answer.** Reject any question where a careful student could defend a second option, or where the wording depends on a convention the question does not state.
7. **Do not edit or delete existing questions.** Add new ones only.

## Input
Exam id, subject, topic, how many (default 20, at most 50 per run so the review stays careful), and the difficulty mix (default about 40% easy, 45% medium, 15% hard).

## Difficulty is set by the exam
Judge difficulty against the exam's own level, not the topic. A medium SSC CHSL question can be an easy SSC CGL one. Within an exam:
- **easy:** one step, recall a rule or do a direct calculation.
- **medium:** two or three steps, or one common trap.
- **hard:** several steps, or combining two ideas from the syllabus.

## Steps
1. Read the manifest entry, then every existing file under `content/jobs-bank/bank/<exam>/<subject-slug>/`. The file for a topic is `<topic-slug>.json`, using the slug rule in `bank_tool.py`.
2. Continue the id pattern already in that file, such as `SSCCGL-QA-PCT-021`. For a new topic, keep the exam and subject parts and choose a short topic code that no other file uses.
3. Draft the questions with the same fields as existing ones: `id`, `name` and `subject` (both the subject name), `chapter` (the topic), `question`, `correct_answer`, three `incorrect_answers`, `explanation`, `difficulty`, `syllabus_ref`, `origin`, and `verification: {"status": "draft", "reviewed_by": null, "reviewed_on": null}`.
   - Wrong options are the answers that common mistakes produce, not random numbers.
   - The explanation shows the working in one or two short lines.
   - Spread the questions across the kinds of problem the topic covers. Do not write twenty versions of one question.
   - Never repeat or lightly reword a question already in the bank.
4. **Machine check.** Every question with a numeric answer gets `machine_check: {"calc": "...", "expected": ...}`, using only numbers, `+ - * / **`, `max`, `ord`, `==` and `and`. `calc` works the answer out from the question's numbers; it never just restates the answer.
5. **Blind solve.** Start the `quiz-solver` agent. It has no file access, so give it everything in the prompt: each question's id, the question, and its four options in shuffled order. Never include the answer, the explanation or a file path. Compare its answers with the key:
   - If it agrees, keep the question.
   - If it disagrees or says ambiguous, work the question again yourself. If the key was wrong, or the question really is ambiguous, drop it. Never change the key to match the agent without working it through yourself.
6. Write the kept questions to the topic file, then run `python3 content/jobs-bank/bank_tool.py validate`. Fix each error, or drop that question.
7. Export the sheet: `python3 content/jobs-bank/bank_tool.py export-review content/jobs-bank/review_batch<N>.csv`, with N one more than the highest existing batch.
8. Report, then stop:
   - Questions added, per difficulty, and the file.
   - Questions dropped, with the reason for each, such as "blind solve disagreed" or "no source for the fact".
   - The review sheet path, and the reminder that a person fills in `decision`, then runs `import-review <csv> "<name>"` and `publish` themselves.
