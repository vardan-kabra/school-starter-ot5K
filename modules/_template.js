// TEMPLATE: copy this file to modules/<your-module>.js, rename it, then
// add <script src="modules/<your-module>.js"></script> to index.html.
// This file itself is NOT loaded by index.html.
App.register({
  id: "my-module", // used in the URL: index.html#/my-module (lowercase, dashes)
  title: "My Module", // shown in the sidebar
  icon: "📋", // any emoji
  async render(root, data) {
    // root = the main area to draw into
    // data = window.SCHOOL_DATA: school, openings, staff, candidates (seed copy - use App.api for live data)
    const { h } = App;
    const candidates = await App.api.listCandidates(); // live data, works in both modes

    const output = h("div", {});
    root.append(
      App.header("My Module", "One line about what this screen is for"),
      h("div", { class: "card" },
        h("h2", {}, "Candidates"),
        App.table(
          [
            { label: "Name", value: (c) => c.name },
            { label: "Role", value: (c) => App.opening(c.openingId).title },
            { label: "Stage", value: (c) => App.stageBadge(c.stage) },
          ],
          candidates.slice(0, 5),
          { onRowClick: (c) => output.replaceChildren(App.notice("You clicked " + c.name)) }
        )
      ),
      h("div", { class: "card" },
        h("h2", {}, "Ask Claude"),
        h("button", { onclick: async () => {
          output.replaceChildren(App.notice("Thinking…"));
          try {
            const text = await App.ai({ prompt: "Give 3 tips for interviewing a science teacher, one line each." });
            output.replaceChildren(h("pre", { class: "ai" }, text));
          } catch (err) { output.replaceChildren(App.notice(err.message, "red")); }
        } }, "Get interview tips"),
        h("div", { style: { marginTop: "12px" } }, output)
      )
    );
  },
});
