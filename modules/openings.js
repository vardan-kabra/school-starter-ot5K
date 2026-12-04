// Openings: the roles we're hiring for, their must-haves and scoring rubric, and the link to apply.
App.register({
  id: "openings",
  title: "Openings",
  icon: "📌",
  async render(root, data) {
    const { h } = App;
    let candidates = [];
    try { candidates = await App.api.listCandidates(); } catch { /* counts just show 0 */ }

    root.append(App.header("Openings", "Share the link with candidates; applications appear here"));

    data.openings.forEach((o) => {
      const link = new URL("apply.html?opening=" + o.id, location.href).href;
      const copyBtn = h("button", {
        onclick: async () => {
          try { await navigator.clipboard.writeText(link); copyBtn.textContent = "Copied!"; } catch { prompt("Copy this link:", link); }
        },
      }, "Copy apply link");

      root.append(
        h("div", { class: "card" },
          h("div", { class: "page-header", style: { marginBottom: "10px" } },
            h("div", {}, h("h2", { style: { margin: 0 } }, o.title), h("p", { class: "muted" }, `${o.type} · posted ${App.date(o.postedOn)} · ${candidates.filter((c) => c.openingId === o.id).length} applications`)),
            h("div", { class: "actions" }, copyBtn, h("a", { class: "btn primary", href: link, target: "_blank" }, "Open form"))
          ),
          h("div", { class: "grid grid-2" },
            h("div", {},
              h("strong", {}, "Must-haves"), h("ul", {}, o.mustHaves.map((x) => h("li", {}, x))),
              h("strong", {}, "Nice to have"), h("ul", {}, o.niceToHaves.map((x) => h("li", {}, x)))
            ),
            h("div", {},
              h("strong", {}, "Scoring rubric"),
              App.table(
                [
                  { label: "Criterion", value: (r) => r.name },
                  { label: "Weight", value: (r) => r.weight + "%", align: "right" },
                  { label: "What good looks like", value: (r) => r.guide },
                ],
                o.rubric
              )
            )
          )
        )
      );
    });
  },
});
