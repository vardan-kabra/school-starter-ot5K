/*
 * app.js - the tiny "framework" behind the starter. You rarely need to change it.
 * Add new screens in modules/ (see modules/_template.js).
 *
 * Two modes, picked automatically:
 *   LIVE  - running on Railway (server.js). Applications, CVs and recordings are saved on the
 *           server; AI calls go through the server, which holds the API key.
 *   TRIAL - running on GitHub Pages (no server). Everything is saved in this browser only;
 *           AI calls go straight from the browser using a key pasted in Settings.
 * Modules don't care which mode is on: they just use App.api and App.ai.
 */
(function () {
  const modules = [];

  // ---------- small helpers ----------

  /** Create an element: App.h("div", { class: "card", onclick: fn }, "Hello", childEl) */
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k === "value") el.value = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }
  const date = (iso) =>
    iso ? new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
  const opening = (id) => window.SCHOOL_DATA.openings.find((o) => o.id === id);
  const staffMember = (id) => window.SCHOOL_DATA.staff.find((s) => s.id === id);

  /** Table: App.table([{ label, value: row => ..., align: "right" }], rows, { empty, rowClass, onRowClick }) */
  function table(columns, rows, opts = {}) {
    if (!rows.length) return h("p", { class: "empty" }, opts.empty || "Nothing to show.");
    return h("div", { class: "table-wrap" },
      h("table", {},
        h("thead", {}, h("tr", {}, columns.map((c) => h("th", { class: c.align === "right" ? "num" : null }, c.label)))),
        h("tbody", {}, rows.map((r) =>
          h("tr", { class: [opts.rowClass ? opts.rowClass(r) : "", opts.onRowClick ? "clickable" : ""].join(" ").trim() || null,
                    onclick: opts.onRowClick ? () => opts.onRowClick(r) : null },
            columns.map((c) => h("td", { class: c.align === "right" ? "num" : null }, c.value(r))))))));
  }
  /** Coloured pill: green, amber, red, blue, grey */
  const badge = (text, color = "grey") => h("span", { class: `badge badge-${color}` }, text);
  const STAGES = ["Applied", "Shortlisted", "Demo lesson", "Interview", "Offer", "Joined", "Rejected"];
  const stageColor = { Applied: "grey", Shortlisted: "blue", "Demo lesson": "amber", Interview: "amber", Offer: "green", Joined: "green", Rejected: "red" };
  const stageBadge = (stage) => badge(stage, stageColor[stage] || "grey");
  const stat = (label, value, sub) =>
    h("div", { class: "stat" }, h("div", { class: "stat-label" }, label), h("div", { class: "stat-value" }, value), sub ? h("div", { class: "stat-sub" }, sub) : null);
  const header = (title, subtitle, ...actions) =>
    h("div", { class: "page-header" }, h("div", {}, h("h1", {}, title), subtitle ? h("p", { class: "muted" }, subtitle) : null), h("div", { class: "actions" }, actions));
  /** Small notice: App.notice("Saved!", "green") */
  const notice = (text, color = "blue") => h("div", { class: `notice notice-${color}` }, text);

  /** Save small settings in this browser */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem("school-starter:" + key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem("school-starter:" + key, JSON.stringify(value)); } catch { /* storage unavailable */ }
    },
  };

  /** File/Blob -> base64 string (no "data:" prefix) */
  function toBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1]);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  // ---------- browser file store for trial mode (IndexedDB) ----------
  const idb = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((resolve, reject) => {
        const req = indexedDB.open("school-starter", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("files");
        req.onsuccess = () => resolve((this.db = req.result));
        req.onerror = () => reject(req.error);
      });
    },
    async put(id, blob) {
      const db = await this.open();
      return new Promise((res, rej) => { const tx = db.transaction("files", "readwrite"); tx.objectStore("files").put(blob, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    },
    async get(id) {
      const db = await this.open();
      return new Promise((res, rej) => { const r = db.transaction("files").objectStore("files").get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    },
  };
  const b64ToBlob = (data, type) => new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type });

  // ---------- App.api: data access (same calls in both modes) ----------
  const api = {
    mode: "trial", // "live" or "trial"
    serverAi: false,
    model: "claude-sonnet-5-5",

    async init() {
      try {
        const r = await fetch("api/health", { cache: "no-store" });
        const j = r.ok ? await r.json() : null;
        if (j && j.mode === "live") { this.mode = "live"; this.serverAi = j.ai; this.model = j.model; this.serverHasPassword = j.adminPassword; }
      } catch { /* no server: trial mode */ }
      if (this.mode === "trial") this.model = store.get("model", "claude-sonnet-5-5");
    },

    _headers() {
      return { "content-type": "application/json", "x-admin-password": store.get("adminPassword", "") };
    },
    async _json(r) {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((typeof j.error === "string" ? j.error : j.error && j.error.message) || `Request failed (${r.status})`);
      return j;
    },
    _trialList() {
      let list = store.get("candidates", null);
      if (!list) { list = JSON.parse(JSON.stringify(window.SCHOOL_DATA.candidates)); store.set("candidates", list); }
      return list;
    },

    /** All candidates (array) */
    async listCandidates() {
      if (this.mode === "live") return this._json(await fetch("api/candidates", { headers: this._headers() }));
      return this._trialList();
    },
    /** Change fields on one candidate, e.g. App.api.updateCandidate("C101", { stage: "Interview" }) */
    async updateCandidate(id, patch) {
      if (this.mode === "live") return this._json(await fetch("api/candidates/" + id, { method: "PATCH", headers: this._headers(), body: JSON.stringify(patch) }));
      const list = this._trialList();
      const c = list.find((x) => x.id === id);
      if (!c) throw new Error("Candidate not found");
      Object.assign(c, patch);
      store.set("candidates", list);
      return c;
    },
    /** Submit an application (used by apply.html). cv/recording = { name, type, data(base64), seconds } */
    async apply(payload) {
      if (this.mode === "live") return this._json(await fetch("api/apply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) }));
      const list = this._trialList();
      const id = "C" + Date.now().toString(36).toUpperCase();
      const save = async (f) => { if (!f) return null; const fid = id + "-" + Math.random().toString(36).slice(2, 8); await idb.put(fid, b64ToBlob(f.data, f.type)); return fid; };
      const cvId = await save(payload.cv), recId = await save(payload.recording);
      list.push({
        id, openingId: payload.openingId, name: payload.name, email: payload.email, phone: payload.phone,
        experienceYears: Number(payload.experienceYears) || 0, currentSchool: payload.currentSchool || "", qualification: payload.qualification || "",
        bEd: Boolean(payload.bEd), aboutMe: payload.aboutMe || "", transcript: payload.transcript || "", stage: "Applied",
        appliedOn: new Date().toISOString().slice(0, 10), source: payload.source || "Website",
        cv: cvId ? { name: payload.cv.name, kind: "local", id: cvId } : null,
        recording: recId ? { kind: "local", id: recId, type: payload.recording.type, seconds: payload.recording.seconds } : null,
        notes: [], ai: {},
      });
      store.set("candidates", list);
      return { ok: true, id };
    },
    /** URL you can put in <a href> or <audio src> for a CV / recording */
    async fileUrl(ref) {
      if (!ref) return null;
      if (ref.kind === "static") return ref.path;
      if (ref.kind === "server") return `api/files/${ref.id}?pw=${encodeURIComponent(store.get("adminPassword", ""))}`;
      const blob = await idb.get(ref.id);
      return blob ? URL.createObjectURL(blob) : null;
    },
    /** The file's contents as base64 (e.g. to send a CV PDF to Claude) */
    async fileBase64(ref) {
      const url = await this.fileUrl(ref);
      if (!url) throw new Error("File not found");
      const r = await fetch(url);
      if (!r.ok) throw new Error("Could not load file");
      return toBase64(await r.blob());
    },
    /** Trial mode only: forget everything saved in this browser */
    resetTrialData() { localStorage.removeItem("school-starter:candidates"); },
  };

  // ---------- App.ai: ask Claude ----------
  /**
   * const text = await App.ai({ prompt: "Write a JD for ...", system: "You are ..." });
   * const obj  = await App.ai({ prompt: "...", json: true });          // parsed JSON back
   * const obj  = await App.ai({ prompt: "Extract ...", pdf: base64, json: true }); // read a PDF
   */
  async function ai({ prompt, system, pdf, json = false, maxTokens = 1500 }) {
    const content = [];
    if (pdf) content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: pdf } });
    content.push({ type: "text", text: json ? prompt + "\n\nRespond with ONLY valid JSON. No markdown, no explanation." : prompt });
    const body = { system: system || "You help an Indian K-12 school with teacher recruitment. Be concise, fair and practical.", messages: [{ role: "user", content }], max_tokens: maxTokens };

    let r;
    if (api.mode === "live") {
      r = await fetch("api/ai", { method: "POST", headers: api._headers(), body: JSON.stringify(body) });
    } else {
      const key = store.get("apiKey", "");
      if (!key) throw new Error("Add your Anthropic API key in Settings first.");
      r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
        body: JSON.stringify({ model: api.model, ...body }),
      });
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((data.error && (data.error.message || data.error)) || `AI request failed (${r.status})`);
    const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
    if (!json) return text;
    const match = text.match(/[\[{][\s\S]*[\]}]/);
    try { return JSON.parse(match ? match[0] : text); } catch { throw new Error("Claude did not return valid JSON. Try again."); }
  }

  // ---------- registration + routing ----------
  function register(mod) {
    if (!mod || !mod.id || !mod.title || typeof mod.render !== "function") { console.error("App.register needs { id, title, render }", mod); return; }
    modules.push(mod);
  }
  function renderNav(activeId) {
    const nav = document.getElementById("nav");
    nav.innerHTML = "";
    modules.forEach((m) => nav.append(h("a", { href: "#/" + m.id, class: m.id === activeId ? "active" : null }, h("span", { class: "icon" }, m.icon || "•"), m.title)));
  }
  async function route() {
    const id = (location.hash.replace(/^#\/?/, "") || (modules[0] && modules[0].id) || "").split("?")[0];
    const mod = modules.find((m) => m.id === id) || modules[0];
    renderNav(mod && mod.id);
    const root = document.getElementById("main");
    root.innerHTML = "";
    if (!mod) return root.append(h("p", {}, "No modules registered yet."));
    document.title = `${mod.title} · ${window.SCHOOL_DATA.school.name}`;
    try {
      await mod.render(root, window.SCHOOL_DATA);
    } catch (err) {
      console.error(err);
      root.append(h("div", { class: "error" }, h("strong", {}, `Something went wrong in "${mod.title}": `), String(err.message || err)));
    }
  }
  async function start() {
    await api.init();
    document.getElementById("school-name").textContent = window.SCHOOL_DATA.school.name;
    const badgeEl = document.getElementById("mode-badge");
    if (badgeEl) badgeEl.replaceChildren(api.mode === "live" ? badge("LIVE", "green") : badge("TRIAL · this browser only", "amber"));
    window.addEventListener("hashchange", route);
    route();
  }

  window.App = { register, start, route, h, date, opening, staffMember, table, badge, stageBadge, STAGES, stat, header, notice, store, toBase64, api, ai, modules };
})();
