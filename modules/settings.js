// Settings: shows which mode the app is in and holds the admin password / API key.
App.register({
  id: "settings",
  title: "Settings",
  icon: "⚙️",
  render(root) {
    const { h } = App;
    const live = App.api.mode === "live";
    const out = h("div", {});

    root.append(App.header("Settings", live ? "Running on the server (live mode)" : "Running without a server (trial mode)"));

    if (live) {
      root.append(
        App.notice("LIVE: applications, CVs and recordings are saved on the server. The AI key stays on the server.", "green"),
        h("div", { class: "card" },
          h("h2", {}, "Admin password"),
          h("p", { class: "muted", style: { marginBottom: "10px" } },
            App.api.serverHasPassword ? "Enter the ADMIN_PASSWORD you set on Railway. It's remembered in this browser." : "No ADMIN_PASSWORD is set on the server, so staff screens are open to anyone with the link. Set one in Railway → Variables."),
          h("div", { class: "row" },
            h("div", { class: "field" }, h("input", { id: "pw", type: "password", value: App.store.get("adminPassword", ""), placeholder: "Admin password" })),
            h("div", {}, h("button", { class: "primary", onclick: () => { App.store.set("adminPassword", document.getElementById("pw").value); out.replaceChildren(App.notice("Saved.", "green")); } }, "Save"))
          ),
          h("p", {}, "AI on server: ", App.api.serverAi ? App.badge("ON · " + App.api.model, "green") : App.badge("OFF · set ANTHROPIC_API_KEY on Railway", "red"))
        )
      );
    } else {
      root.append(
        App.notice("TRIAL: everything is saved in this browser only. Applications sent from other phones won't appear here. Deploy to Railway for the real thing.", "amber"),
        h("div", { class: "card" },
          h("h2", {}, "Anthropic API key"),
          h("p", { class: "muted", style: { marginBottom: "10px" } }, "Stored only in this browser and sent straight to Anthropic. Never put it in the code or the repo."),
          h("div", { class: "field" }, h("label", {}, "API key"), h("input", { id: "key", type: "password", value: App.store.get("apiKey", ""), placeholder: "sk-ant-..." })),
          h("div", { class: "field" }, h("label", {}, "Model"), h("input", { id: "model", value: App.store.get("model", "claude-sonnet-5-5") })),
          h("button", { class: "primary", onclick: () => {
            App.store.set("apiKey", document.getElementById("key").value.trim());
            App.store.set("model", document.getElementById("model").value.trim());
            App.api.model = document.getElementById("model").value.trim();
            out.replaceChildren(App.notice("Saved.", "green"));
          } }, "Save"),
          " ",
          h("button", { onclick: () => { if (confirm("Delete all trial applications saved in this browser?")) { App.api.resetTrialData(); out.replaceChildren(App.notice("Trial data reset.", "green")); } } }, "Reset trial data")
        )
      );
    }

    root.append(
      h("div", { class: "card" },
        h("h2", {}, "Test the AI"),
        h("button", { onclick: async (e) => {
          e.target.disabled = true;
          out.replaceChildren(App.notice("Asking Claude…"));
          try {
            const text = await App.ai({ prompt: "In one friendly sentence, say hello to a school principal who is hiring teachers.", maxTokens: 100 });
            out.replaceChildren(App.notice("Claude says: " + text, "green"));
          } catch (err) {
            out.replaceChildren(App.notice(err.message, "red"));
          }
          e.target.disabled = false;
        } }, "Say hello"),
        h("div", { style: { marginTop: "12px" } }, out)
      )
    );
  },
});
