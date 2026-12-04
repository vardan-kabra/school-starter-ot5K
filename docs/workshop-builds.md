# Workshop builds

Three builds, from easy to hard. Paste each prompt into Claude Code, read the plan, then say **"go ahead"**. The pictures show roughly what yours could look like.

---

## 1. Candidate pipeline (easy, together)

![Pipeline mockup](mockups/pipeline.png)

> Plan a module called "Pipeline". Show all candidates as cards in columns by stage (use App.STAGES), with a filter by role and a name search. Clicking a card shows their details below: contact info, qualification, a link to open their CV, an audio player for their intro recording, and their transcript or about-me text. Let me change their stage from a dropdown and save it with App.api.updateCandidate. Plan only, no code yet.

**Try it:** apply as a test candidate from your phone (`/apply`), then find yourself in the Applied column and move yourself to Shortlisted.

---

## 2. AI screening (together)

![AI screening mockup](mockups/ai-screening.png)

> Plan a module called "AI Screening". For a chosen opening, list its candidates. Add two buttons per candidate:
> 1. "Read CV": send the CV PDF to Claude with App.ai (pdf + json) and extract name, degree, B.Ed, total years, subjects, classes taught, boards, highlights, gaps to clarify, and a one-line summary.
> 2. "Screen": score the candidate 1–5 on each rubric criterion of the opening, with a one-sentence reason each, plus strengths, concerns, a recommendation (Shortlist / Maybe / Not now) and 3 tailored interview questions. Work out the weighted score out of 100 in JavaScript.
> Save results in the candidate's `ai` field. Follow the AI rules in CLAUDE.md about fairness and human decisions. Plan only.

**Talk about it:** does the AI penalise Neha Joshi's career break? Should it? Read the reasons, not just the scores.

### Extras for fast finishers
- **JD writer:** *"Add a 'Write job post' button on each opening: Claude drafts a job description plus a 3-line WhatsApp version."*
- **Interview kit:** *"Add a printable interview sheet per candidate: their summary, the AI questions, a demo-lesson topic, and blank scoring boxes for the panel."*
- **Panel notes summary:** *"Let me paste notes from up to 3 interviewers and get one balanced summary with a hire/no-hire suggestion."*

---

## 3. Interview panel scheduler (stretch, harder)

![Panel scheduler mockup](mockups/panel-scheduler.png)

> Plan a "Panel Scheduler" module. I pick a candidate and 2–3 panel members from staff. Using each person's timetable in data/staff.js (null = free), show a Mon–Sat × 6-period grid highlighting periods where the whole panel is free. If there are fewer than 3 such slots, suggest swapping in another staff member of the same subject or role who would create more slots. When I pick a slot, set the candidate's stage to Interview and generate invite messages for the candidate and each panel member. Plan only.

---

## Your own idea?

One screen, one job: *"Plan a module that helps [who] to [do what] using [which data]. Plan only."*
