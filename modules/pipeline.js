// Pipeline: every candidate as a card, in columns by stage. Click a card to see details and change the stage.
App.register({
  id: "pipeline",
  title: "Pipeline",
  icon: "🗂️",
  async render(root, data) {
    const { h } = App;

    root.append(App.header("Pipeline", "Every candidate by stage. Click a card to see details and move them."));

    let candidates = [];
    try {
      candidates = await App.api.listCandidates();
    } catch (err) {
      root.append(App.notice(err.message, "red"));
      return;
    }

    let selectedId = null;
    let showing = 0; // guards against a slow file loading into the wrong candidate's panel
    let blobUrls = []; // trial mode makes temporary file links; we tidy them up when switching candidate

    // ---------- filter bar ----------
    const roleSelect = h("select", { onchange: () => drawBoard() },
      h("option", { value: "" }, "All roles"),
      data.openings.map((o) => h("option", { value: o.id }, o.title)));
    const searchBox = h("input", { type: "search", placeholder: "Type a name…", oninput: () => drawBoard() });

    const board = h("div", { class: "board" });
    const details = h("div", {});

    root.append(
      h("div", { class: "card" },
        h("div", { class: "row" },
          h("div", { class: "field", style: { marginBottom: 0 } }, h("label", {}, "Role"), roleSelect),
          h("div", { class: "field", style: { marginBottom: 0 } }, h("label", {}, "Search by name"), searchBox))),
      board,
      details
    );

    const roleTitle = (c) => { const o = App.opening(c.openingId); return o ? o.title : "Unknown role"; };

    // ---------- the board ----------
    function drawBoard() {
      const role = roleSelect.value;
      const q = searchBox.value.trim().toLowerCase();
      const visible = candidates.filter((c) =>
        (!role || c.openingId === role) && (!q || (c.name || "").toLowerCase().includes(q)));

      board.replaceChildren(...App.STAGES.map((stage) => {
        const inStage = visible.filter((c) => c.stage === stage);
        return h("div", { class: "column" },
          h("div", { class: "column-head" }, h("strong", {}, stage), App.badge(String(inStage.length))),
          inStage.length
            ? inStage.map((c) =>
                h("div", { class: "cand" + (c.id === selectedId ? " selected" : ""), onclick: () => select(c.id) },
                  h("strong", {}, c.name),
                  h("div", { class: "muted" }, roleTitle(c)),
                  h("div", { class: "muted" }, `${c.experienceYears ?? "—"} yrs experience`)))
            : h("div", { class: "muted", style: { fontSize: "12px" } }, "No one here"));
      }));
    }

    function select(id) {
      selectedId = id;
      drawBoard();
      drawDetails(true);
    }

    // ---------- details panel ----------
    async function drawDetails(scroll, message) {
      const c = candidates.find((x) => x.id === selectedId);
      const mine = ++showing;
      blobUrls.forEach((u) => URL.revokeObjectURL(u));
      blobUrls = [];
      if (!c) { details.replaceChildren(); return; }

      let cvUrl = null, recUrl = null;
      try { cvUrl = await App.api.fileUrl(c.cv); } catch { /* shown as missing below */ }
      try { recUrl = await App.api.fileUrl(c.recording); } catch { /* shown as missing below */ }
      [cvUrl, recUrl].forEach((u) => { if (u && u.startsWith("blob:")) blobUrls.push(u); });
      if (mine !== showing) return; // another card was clicked meanwhile

      const status = h("div", { style: { marginTop: "12px" } }, message || null);
      const stageSelect = h("select", {}, App.STAGES.map((s) => h("option", { value: s }, s)));
      stageSelect.value = c.stage;

      const saveBtn = h("button", { class: "primary", onclick: async () => {
        const newStage = stageSelect.value;
        if (newStage === c.stage) { status.replaceChildren(App.notice(`${c.name} is already in "${c.stage}".`)); return; }
        saveBtn.disabled = true;
        status.replaceChildren(App.notice("Saving…"));
        try {
          await App.api.updateCandidate(c.id, { stage: newStage });
          c.stage = newStage;
          drawBoard();
          drawDetails(false, App.notice(`Saved. ${c.name} moved to "${newStage}".`, "green"));
        } catch (err) {
          saveBtn.disabled = false;
          stageSelect.value = c.stage;
          status.replaceChildren(App.notice("Could not save: " + err.message, "red"));
        }
      } }, "Save stage");

      const kv = (pairs) => h("dl", { class: "kv" }, pairs.flatMap(([k, v]) => [h("dt", {}, k), h("dd", {}, v || "—")]));

      details.replaceChildren(
        h("div", { class: "card" },
          h("div", { class: "page-header", style: { marginBottom: "10px" } },
            h("div", {},
              h("h2", { style: { margin: 0 } }, c.name),
              h("p", { class: "muted" }, roleTitle(c))),
            h("div", { class: "actions" }, App.stageBadge(c.stage))),

          h("div", { class: "row", style: { gap: "24px" } },
            h("div", { style: { flex: "1 1 280px", minWidth: 0 } },
              h("h3", {}, "Contact"),
              kv([
                ["Email", c.email ? h("a", { href: "mailto:" + c.email }, c.email) : null],
                ["Phone", c.phone ? h("a", { href: "tel:" + c.phone }, c.phone) : null],
              ]),
              h("h3", {}, "Background"),
              kv([
                ["Qualification", c.qualification],
                ["B.Ed", c.bEd ? "Yes" : "No"],
                ["Experience", c.experienceYears != null ? c.experienceYears + " years" : null],
                ["Current school", c.currentSchool],
                ["Applied on", App.date(c.appliedOn)],
                ["Source", c.source],
              ])),
            h("div", { style: { flex: "1 1 280px", minWidth: 0 } },
              h("h3", {}, "CV"),
              cvUrl
                ? h("p", {}, h("a", { class: "btn", href: cvUrl, target: "_blank", rel: "noopener" }, "Open CV"))
                : h("p", { class: "muted" }, "No CV uploaded."),
              h("h3", {}, "Intro recording"),
              recUrl
                ? h("audio", { controls: true, src: recUrl, style: { width: "100%" } })
                : h("p", { class: "muted" }, "No recording."),
              h("h3", {}, "Change stage"),
              h("div", { class: "row", style: { alignItems: "center" } }, stageSelect, saveBtn),
              h("p", { class: "muted", style: { fontSize: "12px" } }, "The stage only changes when you press Save."),
              status)),

          h("h3", {}, "About me"),
          c.aboutMe ? h("p", {}, c.aboutMe) : h("p", { class: "muted" }, "Nothing written."),
          h("h3", {}, "Transcript of intro"),
          c.transcript ? h("pre", { class: "ai" }, c.transcript) : h("p", { class: "muted" }, "No transcript."))
      );
      if (scroll) details.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    drawBoard();
    details.replaceChildren(h("p", { class: "empty" }, "Click a card to see that candidate's details here."));
  },
});
