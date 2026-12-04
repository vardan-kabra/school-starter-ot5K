# School Hiring Starter 🏫

A mini teacher-recruitment app you extend by **talking to Claude**. It's made for school founders and principals who have never written code.

- **Public application form:** candidates upload a CV (PDF) and record a 60-second introduction.
- **Hiring desk:** dashboard, openings with scoring rubrics, staff, and settings.
- **Claude built in:** `App.ai()` can write, read PDFs, and score against a rubric.

In the workshop you'll add: **1)** a candidate pipeline, **2)** AI CV reading and screening, and, if you're fast, **3)** an interview panel scheduler. See [`docs/workshop-builds.md`](docs/workshop-builds.md).

---

## Before the workshop (10 minutes)

1. **GitHub:** create an account at github.com.
2. **Anthropic API key:** at platform.claude.com, create an account, add billing, **buy a small amount of credit and keep auto-reload off**, then create an API key. Keep it somewhere safe. *(Your Claude subscription doesn't include API usage. This is separate.)*
3. **Railway:** sign up at railway.com **with your GitHub account**.
4. **Claude Code:** open claude.ai/code and connect GitHub when asked.

## Go live (about 10 minutes, in the workshop)

**Option A: one click (recommended).** Your facilitator shares a **Deploy on Railway** link. Click it, then:
1. Paste your `ANTHROPIC_API_KEY`, and choose an `ADMIN_PASSWORD` (any password you'll remember).
2. Click **Deploy**. Railway copies this repo into your GitHub account and starts the app.
3. In Railway, open the service → **Settings → Networking → Generate Domain**. That's your live link.
4. Open the link → **Settings** → enter your admin password. Then open `/apply` on your phone and apply as a test candidate.

**Option B: by hand.** Click **Use this template** on GitHub to make your own repo. Then in Railway: **New Project → Deploy from GitHub repo** → pick it, and:
- **Variables:** `ANTHROPIC_API_KEY`, `ADMIN_PASSWORD`, `DATA_DIR=/data`
- **Volume:** right-click the service → **Attach volume** → mount path `/data` *(without this, applications are wiped on every deploy)*
- **Settings → Networking → Generate Domain**

**Railway not working?** Use **GitHub Pages trial mode**: in your GitHub repo go to **Settings → Pages → Deploy from a branch → `main` / root**. After a minute the app is at `https://<you>.github.io/<repo>/`. In trial mode everything is saved in your browser only, and you paste your API key in **Settings**. It's fine for building and demoing.

## Build with Claude Code

Open **claude.ai/code**, pick your repo, and start with: *"Explain this repo to me like I'm a principal."*

**The loop:** ask → read the plan → "go ahead" → review the change → create the pull request → **merge** → wait about a minute → refresh your live link.

Stuck? The `finished` branch has the pipeline and AI screening already built.

---

⚠️ **Demo only.** Use the fake CVs in `samples/cv/`. Don't collect real applicants' data until you've thought through consent, storage and access. AI scores are suggestions; a person makes every hiring decision.
