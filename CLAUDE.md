# CLAUDE.md: read this first

You are helping a **school founder or principal who is not a programmer** build a small teacher-recruitment app for their school. Keep things simple, explain in plain language, and avoid jargon.

## What this repo is

A mini hiring app for a fictional school, **Sunrise Valley School, Ahmedabad (CBSE)**. Candidates apply through a public form (`apply.html`) with their CV (PDF) and a 60-second recorded introduction. Staff review applications in the hiring desk (`index.html`). Claude is used through `App.ai()`.

It runs in two modes, chosen automatically. **Every feature must work in both.**

| | LIVE (Railway) | TRIAL (GitHub Pages) |
| --- | --- | --- |
| Backend | `server.js` (Node, no npm packages) | none |
| Data | `DATA_DIR/candidates.json` + uploaded files | the browser (localStorage + IndexedDB) |
| AI | browser → `/api/ai` → server adds the key → Anthropic | browser → Anthropic directly, key from Settings |

Modules never talk to storage or Anthropic directly: they only use `App.api.*` and `App.ai()`. Keep it that way.

## Files

```
index.html          Hiring desk. Loads data → app.js → modules (in sidebar order) → App.start().
apply.html/apply.js Public application form: CV upload, audio recording, live transcript.
app.js              Tiny framework: App.register, routing, helpers, App.api (data), App.ai (Claude).
server.js           Backend for Railway: static files + /api/*. No dependencies. Rarely change.
styles.css          Shared look. Reuse its classes.
modules/*.js        One file per screen. THIS is where new features go.
modules/_template.js  Copy this to start a module (not loaded itself).
data/*.js           Fake data on window.SCHOOL_DATA: school, openings, staff, candidates (seed).
samples/cv/*.pdf    Fake CVs. upload-*.pdf are for testing the apply form.
scripts/generate_data.py  Regenerates the fake data and CVs.
docs/               Workshop handouts and mockups.
```

## Adding a module (the usual task)

1. Create `modules/<kebab-name>.js` from `modules/_template.js`.
2. `App.register({ id, title, icon, async render(root, data) { ... } })`.
3. Add `<script src="modules/<kebab-name>.js"></script>` to `index.html` in the Modules block, before `App.start()`.

Use **classic scripts only**: no `import`/`export`, no build step, no npm packages, no CDNs.

## Helpers

| Helper | Use |
| --- | --- |
| `await App.api.listCandidates()` | All candidates (live data) |
| `await App.api.updateCandidate(id, patch)` | Save changes, e.g. `{ stage: "Interview" }` or `{ ai: {...c.ai, screening} }` |
| `await App.api.fileUrl(c.cv)` / `fileUrl(c.recording)` | URL for `<a href>` / `<audio src>` |
| `await App.api.fileBase64(c.cv)` | CV PDF as base64, to send to Claude |
| `await App.ai({ prompt, system, pdf, json, maxTokens })` | Ask Claude. `json: true` returns a parsed object. `pdf: base64` lets Claude read a PDF. |
| `App.h(tag, attrs, ...children)` | Create elements (`onclick` etc. take functions) |
| `App.header`, `App.stat`, `App.table(cols, rows, {onRowClick, rowClass, empty})`, `App.badge`, `App.stageBadge`, `App.notice(text, color)` | UI building blocks |
| `App.opening(id)`, `App.staffMember(id)`, `App.date(iso)`, `App.STAGES` | Look-ups and formatting |
| `App.store.get/set` | Small per-browser settings |

CSS classes: `card`, `grid grid-2|3|4`, `row` + `field` (forms), `kv` (definition list), `board`/`column`/`cand` (kanban), `muted`, `empty`, `pre.ai` (AI text output), `primary` buttons.

## Data

- `school`: name, city, board, `today` (treat as **2026-11-21** for seed data), `days` (Mon–Sat), `periods` (6).
- `openings` (2): id, title, subject, classes, mustHaves, niceToHaves, `rubric` [{name, weight (%), guide}].
- `staff` (10): id, name, role (Principal, HODs, Teachers…), subject, email, `timetable[day][periodIndex]` = class id or `null` when free.
- `candidates`: id, openingId, name, email, phone, experienceYears, currentSchool, qualification, bEd, aboutMe, transcript, stage (one of `App.STAGES`), appliedOn, source, `cv` (file ref or null), `recording` (file ref with type, seconds, or null), notes [], `ai` {} (store AI results here, e.g. `ai.profile`, `ai.screening`).

Never add real people's data.

## AI rules for this app (important)

- AI output is **advice for a human**. Every screen that shows an AI score must say a person decides. Never auto-reject.
- Prompts that judge candidates must tell Claude to use only evidence about teaching ability, ignore gender/age/religion/caste/marital status/college prestige, not penalise career breaks, and say when evidence is missing.
- Do maths (weighted totals) in JavaScript, not in the prompt.
- Show errors from `App.ai` with `App.notice(err.message, "red")`, e.g. a missing API key.
- Claude cannot listen to audio. Use `transcript` (from the browser) and `aboutMe` text.
- For long JSON answers (screening, CV extraction) pass maxTokens: 4000 to App.ai, and disable the button while a request is running.

## How to work with this user

- **Plan first.** For a new feature, give a short plain-language plan before coding unless they say "go ahead".
- **Keep changes small**: usually one new file in `modules/` and one line in `index.html`. Don't change `server.js` or `app.js` unless the feature truly needs it, and say so first.
- Don't invent data fields silently. Store new per-candidate info inside `ai` or `notes`, or ask.
- Make screens readable on a phone.
- After a change, summarise in 2–3 plain bullets and remind them: **merge the pull request; Railway redeploys automatically in about a minute** (or GitHub Pages, if they're in trial mode).
