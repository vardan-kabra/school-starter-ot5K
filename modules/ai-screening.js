// AI Screening: for one opening, let Claude read each CV and score the candidate against the rubric.
// AI output is advice for a person. Nothing here changes a candidate's stage.
App.register({
  id: "ai-screening",
  title: "AI Screening",
  icon: "🤖",
  async render(root, data) {
    const { h } = App;
    const RECS = ["Shortlist", "Maybe", "Not now"];
    const REC_COLOR = { Shortlist: "green", Maybe: "amber", "Not now": "grey" };

    // The fairness rules every judging prompt must carry (see CLAUDE.md).
    const FAIR = [
      "Rules you must follow:",
      "- Use only evidence about teaching ability: subject knowledge, training, classroom experience, teaching approach and communication.",
      "- Ignore gender, age, religion, caste, marital status, family situation, home town and how prestigious a college or school is.",
      "- Do not penalise career breaks or gaps. A gap is only something to ask about politely, never a reason for a lower score.",
      "- If evidence for something is missing, say it is missing. Do not guess, and do not assume the worst.",
      "- Your output is advice for a human reviewer, who makes the decision.",
    ].join("\n");

    root.append(
      App.header("AI Screening", "Claude reads CVs and scores candidates against the rubric, to help you prepare"),
      App.notice("AI output is advice only. A person reads it, checks it and decides. Nobody is shortlisted or rejected automatically, and nothing on this screen changes a candidate's stage.", "amber")
    );

    let candidates = [];
    try {
      candidates = await App.api.listCandidates();
    } catch (err) {
      root.append(App.notice(err.message, "red"));
      return;
    }

    let openingId = App.store.get("screeningOpening", data.openings[0].id);
    if (!App.opening(openingId)) openingId = data.openings[0].id;
    let selectedId = null;
    let busy = null; // { id, kind } while a Claude request is running

    const openingSelect = h("select", { onchange: () => {
      openingId = openingSelect.value;
      App.store.set("screeningOpening", openingId);
      selectedId = null;
      draw();
    } }, data.openings.map((o) => h("option", { value: o.id }, o.title)));
    openingSelect.value = openingId;

    const rubricBox = h("div", {});
    const listBox = h("div", {});
    const status = h("div", {});
    const results = h("div", {});

    root.append(
      h("div", { class: "card" },
        h("div", { class: "field" }, h("label", {}, "Opening"), openingSelect),
        rubricBox),
      h("div", { class: "card" }, h("h2", {}, "Candidates"), listBox),
      status,
      results
    );

    // ---------- small helpers ----------
    const today = () => new Date().toISOString().slice(0, 10);
    const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => String(x).trim()).filter(Boolean);
    const show = (v) => { const l = asList(v); return l.length ? l.join(", ") : "Not stated"; };
    const bullets = (v, empty) => { const l = asList(v); return l.length ? h("ul", {}, l.map((x) => h("li", {}, x))) : h("p", { class: "muted" }, empty); };
    const kv = (pairs) => h("dl", { class: "kv" }, pairs.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v)]));

    /** Weighted score out of 100, worked out here in code (never by Claude). */
    function weightedTotal(scores) {
      const totalWeight = scores.reduce((sum, s) => sum + s.weight, 0);
      if (!totalWeight) return 0;
      const earned = scores.reduce((sum, s) => sum + (s.score / 5) * s.weight, 0);
      return Math.round((earned / totalWeight) * 100);
    }

    async function save(c, patch) {
      const ai = { ...(c.ai || {}), ...patch };
      await App.api.updateCandidate(c.id, { ai });
      c.ai = ai;
    }

    // ---------- Read CV ----------
    async function readCv(c) {
      if (c.ai && c.ai.profile && !confirm(`${c.name}'s CV has already been read. Read it again and replace the saved result?`)) return;
      await run(c, "cv", "Reading the CV… this can take up to 20 seconds.", async () => {
        const pdf = await App.api.fileBase64(c.cv);
        const out = await App.ai({
          pdf, json: true, maxTokens: 4000,
          system: "You extract facts from teacher CVs for an Indian K-12 school. You report only what the CV says and never guess.",
          prompt: [
            "Read the attached CV and extract the facts below. This is fact extraction only: do not judge or rank the candidate.",
            'If the CV does not state something, use "Not stated" (or an empty list). Do not guess.',
            "Do not include age, gender, religion, caste, marital status, photo or address details in any field.",
            "",
            "Return a JSON object with exactly these keys:",
            '- "degree": highest subject degree, with subject and year if given (string)',
            '- "bEd": "Yes", "No" or "Not stated"',
            '- "experienceYears": total years of teaching experience as a number, or null if not stated',
            '- "subjects": subjects taught (list of strings)',
            '- "classesTaught": classes or grades taught, e.g. "6-8" (string)',
            '- "boards": school boards taught, e.g. CBSE, ICSE, GSEB, IB (list of strings)',
            '- "highlights": up to 4 teaching-related highlights (list of short strings)',
            '- "gapsToClarify": things a reviewer should politely ask about because the CV is unclear or silent, e.g. missing dates. Neutral wording, not criticism (list of short strings)',
            '- "summary": one neutral sentence summarising the teaching background (string)',
          ].join("\n"),
        });
        if (!out || typeof out !== "object" || Array.isArray(out)) throw new Error("Claude's answer was not in the expected form. Please try again.");
        const years = Number(out.experienceYears);
        const profile = {
          degree: String(out.degree || "Not stated"),
          bEd: ["Yes", "No"].find((x) => x.toLowerCase() === String(out.bEd).trim().toLowerCase()) || "Not stated",
          experienceYears: out.experienceYears === null || out.experienceYears === "" || !Number.isFinite(years) ? null : years,
          subjects: asList(out.subjects),
          classesTaught: String(out.classesTaught || "Not stated"),
          boards: asList(out.boards),
          highlights: asList(out.highlights),
          gapsToClarify: asList(out.gapsToClarify),
          summary: String(out.summary || ""),
          readOn: today(),
        };
        await save(c, { profile });
        return `CV read for ${c.name}. Saved.`;
      });
    }

    // ---------- Screen ----------
    async function screen(c) {
      if (c.ai && c.ai.screening && !confirm(`${c.name} has already been screened. Screen again and replace the saved result?`)) return;
      const o = App.opening(c.openingId);
      await run(c, "screen", "Screening… this can take up to 20 seconds.", async () => {
        const p = c.ai && c.ai.profile;
        // Name, email and phone are deliberately left out: they say nothing about teaching ability.
        const evidence = [
          "FROM THE APPLICATION FORM",
          `Qualification: ${c.qualification || "Not stated"}`,
          `B.Ed: ${c.bEd === true ? "Yes" : c.bEd === false ? "No" : "Not stated"}`,
          `Teaching experience (years): ${c.experienceYears ?? "Not stated"}`,
          `Current school: ${c.currentSchool || "Not stated"}`,
          `About me (written by the candidate): ${c.aboutMe || "Nothing written"}`,
          `Transcript of spoken introduction (automatic, may contain errors): ${c.transcript || "No transcript available"}`,
          "",
          p ? "FACTS EXTRACTED FROM THE CV" : "CV: has not been read. Judge on the application form only and say where CV evidence is missing.",
          ...(p ? [
            `Degree: ${p.degree}`, `B.Ed: ${p.bEd}`, `Experience (years): ${p.experienceYears ?? "Not stated"}`,
            `Subjects: ${show(p.subjects)}`, `Classes taught: ${p.classesTaught}`, `Boards: ${show(p.boards)}`,
            `Highlights: ${show(p.highlights)}`, `Unclear in the CV: ${show(p.gapsToClarify)}`, `Summary: ${p.summary}`,
          ] : []),
        ].join("\n");

        const out = await App.ai({
          json: true, maxTokens: 4000,
          system: "You help a school's hiring panel prepare by giving a fair, evidence-based first read of a teaching application. " + FAIR,
          prompt: [
            `ROLE: ${o.title} (subject: ${o.subject}, classes ${o.classes})`,
            `Must-haves: ${o.mustHaves.join("; ")}`,
            `Nice to have: ${o.niceToHaves.join("; ")}`,
            "",
            "RUBRIC (score every criterion):",
            ...o.rubric.map((r, i) => `${i + 1}. ${r.name}: ${r.guide}`),
            "",
            "CANDIDATE EVIDENCE",
            evidence,
            "",
            FAIR,
            "",
            "Score each rubric criterion from 1 to 5 (whole numbers; 1 = no evidence or far from the guide, 3 = partly meets it, 5 = clearly meets it).",
            "Do NOT calculate a total or overall score.",
            "",
            "Return a JSON object with exactly these keys:",
            `- "scores": a list with one item per criterion, in the same order as the rubric, each {"criterion": the exact criterion name, "score": 1-5, "reason": one sentence citing the evidence, or saying evidence is missing}`,
            '- "strengths": 2 to 4 short points (list of strings)',
            '- "concerns": 0 to 4 short points about teaching fit or missing evidence (list of strings)',
            '- "recommendation": exactly one of "Shortlist", "Maybe", "Not now"',
            '- "questions": exactly 3 interview questions tailored to this candidate and role (list of strings)',
          ].join("\n"),
        });

        // Check Claude's answer before trusting it.
        const given = out && Array.isArray(out.scores) ? out.scores : [];
        const norm = (s) => String(s || "").trim().toLowerCase();
        const scores = o.rubric.map((r, i) => {
          const hit = given.find((g) => g && norm(g.criterion) === norm(r.name)) || (given.length === o.rubric.length ? given[i] : null);
          const score = hit ? Number(hit.score) : NaN;
          if (!Number.isInteger(score) || score < 1 || score > 5) throw new Error(`Claude did not give a valid 1–5 score for "${r.name}". Nothing was saved. Please try again.`);
          return { name: r.name, weight: r.weight, score, reason: String(hit.reason || "No reason given.") };
        });
        const recommendation = RECS.find((x) => x.toLowerCase() === norm(out.recommendation));
        if (!recommendation) throw new Error("Claude did not give a clear recommendation. Nothing was saved. Please try again.");

        const screening = {
          scores,
          total: weightedTotal(scores), // maths done in JavaScript
          strengths: asList(out.strengths),
          concerns: asList(out.concerns),
          recommendation,
          questions: asList(out.questions).slice(0, 3),
          usedCv: Boolean(p),
          screenedOn: today(),
        };
        await save(c, { screening });
        return `Screening saved for ${c.name}. Please read the reasons before deciding.`;
      });
    }

    /** Runs one Claude job with the buttons disabled, and shows progress, success or the error. */
    async function run(c, kind, waitText, job) {
      if (busy) return;
      busy = { id: c.id, kind };
      selectedId = c.id;
      status.replaceChildren(App.notice(waitText));
      draw();
      try {
        const done = await job();
        status.replaceChildren(App.notice(done, "green"));
      } catch (err) {
        status.replaceChildren(App.notice(err.message, "red"));
      }
      busy = null;
      draw();
      results.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    // ---------- drawing ----------
    function draw() {
      const o = App.opening(openingId);
      rubricBox.replaceChildren(
        h("strong", {}, "Scoring rubric"),
        App.table(
          [
            { label: "Criterion", value: (r) => r.name },
            { label: "Weight", value: (r) => r.weight + "%", align: "right" },
            { label: "What good looks like", value: (r) => r.guide },
          ],
          o.rubric)
      );

      const mine = candidates.filter((c) => c.openingId === openingId);
      const button = (c, kind, label, fn, off) => h("button", {
        class: kind === "screen" ? "primary" : null,
        disabled: Boolean(busy) || off,
        onclick: (e) => { e.stopPropagation(); fn(c); },
      }, busy && busy.id === c.id && busy.kind === kind ? "Working…" : label);

      // Rows that wrap, so the buttons stay visible on a phone.
      const pick = (c) => { selectedId = c.id; draw(); results.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
      listBox.replaceChildren(...(mine.length ? mine.map((c) => {
        const s = c.ai && c.ai.screening;
        return h("div", {
          class: "cand" + (c.id === selectedId ? " selected" : ""),
          style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 16px", fontSize: "14px", padding: "10px 12px" },
          onclick: () => pick(c),
        },
          h("div", { style: { flex: "1 1 200px", minWidth: 0 } },
            h("strong", {}, c.name), " ", App.stageBadge(c.stage),
            h("div", { class: "muted", style: { fontSize: "12px", marginTop: "2px" } },
              !c.cv ? "No CV uploaded" : c.ai && c.ai.profile ? "CV read" : "CV not read yet")),
          h("div", { style: { flex: "1 1 150px" } },
            s ? [h("strong", {}, s.total + " / 100"), " ", App.badge("AI suggests: " + s.recommendation, REC_COLOR[s.recommendation])]
              : h("span", { class: "muted" }, "Not screened")),
          h("div", { style: { display: "flex", gap: "6px", flexWrap: "wrap" } },
            button(c, "cv", c.cv ? "Read CV" : "No CV", readCv, !c.cv),
            button(c, "screen", "Screen", screen, false)));
      }) : [h("p", { class: "empty" }, "No applications for this opening yet.")]));

      drawResults(candidates.find((c) => c.id === selectedId));
    }

    function drawResults(c) {
      if (!c) { results.replaceChildren(h("p", { class: "empty" }, "Click a candidate, or press Read CV or Screen, to see results here.")); return; }
      const p = c.ai && c.ai.profile;
      const s = c.ai && c.ai.screening;

      const cvCard = h("div", { class: "card" },
        h("h2", {}, "What the CV says"),
        p ? [
          h("p", {}, p.summary),
          kv([
            ["Degree", p.degree],
            ["B.Ed", p.bEd],
            ["Experience", p.experienceYears == null ? "Not stated" : p.experienceYears + " years"],
            ["Subjects", show(p.subjects)],
            ["Classes taught", p.classesTaught],
            ["Boards", show(p.boards)],
          ]),
          h("h3", {}, "Highlights"), bullets(p.highlights, "None found."),
          h("h3", {}, "Gaps to clarify"), bullets(p.gapsToClarify, "Nothing flagged."),
          h("p", { class: "muted", style: { fontSize: "12px" } }, `Read by AI on ${App.date(p.readOn)}. AI can misread a CV: check against the original before relying on it.`),
        ] : h("p", { class: "muted" }, c.cv ? "Not read yet. Press Read CV." : "This candidate has not uploaded a CV."));

      const screenCard = h("div", { class: "card" },
        h("h2", {}, "Screening against the rubric"),
        s ? [
          h("div", { class: "grid grid-2", style: { marginBottom: "14px" } },
            App.stat("Weighted score", s.total + " / 100", "Calculated by the app from the scores below"),
            App.stat("AI suggests", s.recommendation, "A suggestion only. You decide.")),
          s.usedCv ? null : App.notice("The CV had not been read when this was screened, so it is based on the application form only.", "amber"),
          ...s.scores.map((r) => h("div", { style: { borderTop: "1px solid var(--line)", padding: "10px 0" } },
            h("div", { style: { display: "flex", justifyContent: "space-between", gap: "12px" } },
              h("span", {}, h("strong", {}, r.name), h("span", { class: "muted" }, ` · weight ${r.weight}%`)),
              h("strong", { style: { whiteSpace: "nowrap" } }, r.score + " / 5")),
            h("div", { class: "muted" }, r.reason))),
          h("div", { class: "row", style: { gap: "24px", marginTop: "14px" } },
            h("div", { style: { flex: "1 1 260px", minWidth: 0 } }, h("h3", {}, "Strengths"), bullets(s.strengths, "None listed.")),
            h("div", { style: { flex: "1 1 260px", minWidth: 0 } }, h("h3", {}, "Concerns"), bullets(s.concerns, "None listed."))),
          h("h3", {}, "Interview questions to consider"),
          h("ol", {}, s.questions.map((q) => h("li", {}, q))),
          App.notice(`Screened by AI on ${App.date(s.screenedOn)}. This is advice to help you prepare, not a decision. A person on the hiring panel decides, and changes the stage in Pipeline.`, "amber"),
        ] : h("p", { class: "muted" }, "Not screened yet. Press Screen."));

      results.replaceChildren(
        h("div", { class: "page-header", style: { marginBottom: "10px" } },
          h("div", {}, h("h2", { style: { margin: 0 } }, c.name), h("p", { class: "muted" }, App.opening(c.openingId).title)),
          h("div", { class: "actions" }, App.stageBadge(c.stage))),
        cvCard,
        screenCard
      );
    }

    draw();
  },
});
