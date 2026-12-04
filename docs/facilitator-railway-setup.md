# Facilitator: make the "Deploy on Railway" button

Do this once, a few days before the workshop. It turns setup into one click for attendees.

1. Push this repo to GitHub (public) with both branches: `git push -u origin --all`. Tick **Settings → Template repository**.
2. In Railway, deploy it yourself once (**New Project → Deploy from GitHub repo**) and check it works:
   - Variables: `ANTHROPIC_API_KEY`, `ADMIN_PASSWORD`, `DATA_DIR=/data`
   - Attach a **Volume** mounted at `/data`
   - Generate a domain, open `/api/health`: it should say `"mode":"live","ai":true`
3. Turn that project into a template: Railway **Project Settings → Generate Template from Project** (or create one under Workspace → Templates). In the template:
   - Source: your GitHub repo, branch `main`
   - Variables: `ANTHROPIC_API_KEY` (required, **no default, ask the user**), `ADMIN_PASSWORD` (required, ask the user), `DATA_DIR` = `/data`
   - Volume: mount path `/data`
   - Networking: public domain on
4. Publish the template and copy its **Deploy** link (it looks like `https://railway.com/deploy/...`). Put it in your attendee email and on a slide.
5. Test the link from a fresh Railway account (new accounts get a trial). Time it end to end.

Notes:
- When an attendee deploys a template whose source is a GitHub repo, Railway can copy the repo into **their** GitHub account, so Claude Code can push to it and Railway redeploys on every merge. Check that "eject"/copy behaviour in your test run; if it deploys from *your* repo instead, attendees should use README Option B (Use this template → Deploy from GitHub repo).
- Some new Railway accounts get a limited trial after automated checks. Those attendees use GitHub Pages trial mode (README) or pair with a neighbour.
- Never put your own API key in the template defaults.
