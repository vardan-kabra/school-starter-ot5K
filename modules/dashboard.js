// Dashboard: hiring at a glance.
App.register({
  id: "dashboard",
  title: "Dashboard",
  icon: "🏠",
  async render(root, data) {
    const { h } = App;
    root.append(App.header("Hiring dashboard", `${data.school.name}, ${data.school.city} · ${data.school.board}`));

    let candidates;
    try {
      candidates = await App.api.listCandidates();
    } catch (err) {
      root.append(App.notice(err.message + " (Go to Settings.)", "red"));
      return;
    }

    const count = (stage) => candidates.filter((c) => c.stage === stage).length;
    root.append(
      h("div", { class: "grid grid-4", style: { marginBottom: "16px" } },
        App.stat("Open roles", data.openings.filter((o) => o.status === "Open").length),
        App.stat("Applications", candidates.length, `${count("Applied")} not yet reviewed`),
        App.stat("In interviews", count("Demo lesson") + count("Interview"), "demo lesson or interview"),
        App.stat("Offers", count("Offer") + count("Joined"))
      )
    );

    const latest = [...candidates].sort((a, b) => (b.appliedOn || "").localeCompare(a.appliedOn || "")).slice(0, 8);
    root.append(
      h("div", { class: "card" },
        h("h2", {}, "Latest applications"),
        App.table(
          [
            { label: "Name", value: (c) => c.name },
            { label: "Role", value: (c) => (App.opening(c.openingId) || {}).title || c.openingId },
            { label: "Experience", value: (c) => `${c.experienceYears} yrs`, align: "right" },
            { label: "Applied", value: (c) => App.date(c.appliedOn) },
            { label: "CV", value: (c) => (c.cv ? "📄" : "—") },
            { label: "Intro", value: (c) => (c.recording ? "🎙️" : c.aboutMe ? "✍️" : "—") },
            { label: "Stage", value: (c) => App.stageBadge(c.stage) },
          ],
          latest
        ),
        h("p", { class: "muted", style: { marginTop: "12px" } },
          "Share the application form: ", h("a", { href: "apply.html", target: "_blank" }, "apply.html"), " (see Openings for role-specific links).")
      )
    );
  },
});
