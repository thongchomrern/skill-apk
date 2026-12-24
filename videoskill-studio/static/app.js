/* ============================================================================
   VideoSkill Studio — Interactive Client Application
   ============================================================================ */

(() => {
  "use strict";

  const I18N = {
    km: {
      nav_extract: "បំបែកវីដេអូ",
      nav_library: "បណ្ណាល័យ Skill",
      nav_packs: "គម្រោងវីដេអូ",
      nav_settings: "ការកំណត់",
      hero_title: "បំបែកវីដេអូណាមួយ ទៅជា Skill បង្កើតវីដេអូ",
      hero_sub: "ដាក់លីង YouTube, TikTok, Facebook ឬបង្ហោះឯកសារវីដេអូ ដើម្បីទាញយក Blueprint, AI Prompts, <code>SKILL.md</code> និងយកទៅបង្កើតវីដេអូថ្មីៗបានភ្លាមៗ។",
      tab_url: "ដាក់លីងវីដេអូ (Link)",
      tab_upload: "បង្ហោះឯកសារវីដេអូ (File)",
      hint_auto_detect: "ស្គាល់ Platform ដោយស្វ័យប្រវត្តិ",
      lbl_title_opt: "ចំណងជើង ឬឈ្មោះ Skill (ស្រេចចិត្ត)",
      lbl_duration_opt: "រយៈពេលប៉ាន់ស្មាន (វិនាទី)",
      lbl_notes_opt: "កំណត់ចំណាំ / Transcript / ស្ទីលដែលអ្នកចូលចិត្ត",
      lbl_video_style: "ប្រភេទវីដេអូ / ស្ទីល (Video Type)",
      lbl_target_plat: "Platform គោលដៅ",
      btn_extract_skill: "បំបែកជា Skill ឥឡូវ",
      drop_title: "អូសទម្លាក់ឯកសារវីដេអូទីនេះ ឬចុចជ្រើសរើស",
      drop_sub: "MP4, MOV, WebM — ទាញយក Keyframes, រយៈពេល, ខ្នាត Aspect Ratio និង Palette ពណ៌ពិតៗក្នុង Browser ភ្លាមៗ",
      btn_choose_video: "ជ្រើសរើសវីដេអូ",
      btn_change_file: "ប្តូរវីដេអូ",
      prog_1: "អានព័ត៌មានវីដេអូ",
      prog_2: "ទាញរចនាសម្ព័ន្ធ & Hook",
      prog_3: "សរសេរ AI Prompts",
      prog_4: "បង្កើត SKILL.md",
      sample_heading: "សាកល្បង Skill គំរូ",
      sample_sub: "ចុចលើ Skill ណាមួយ ដើម្បីមើល Blueprint, AI Prompts, SKILL.md និងសាកបង្កើតវីដេអូថ្មីភ្លាមៗ។",
      btn_view_library: "មើលទាំងអស់ →",
      library_title: "បណ្ណាល័យ Skill របស់អ្នក",
      library_sub: "រាល់វីដេអូដែលអ្នកបានបំបែក ត្រូវបានរក្សាទុកទីនេះ ដើម្បីយកទៅប្រើបង្កើតវីដេអូថ្មីៗម្ដងហើយម្ដងទៀត។",
      btn_new_extract: "+ បំបែកវីដេអូថ្មី",
      lib_empty: "រកមិនឃើញ Skill ដែលត្រូវគ្នាទេ។",
      btn_back: "ត្រឡប់ក្រោយ",
      btn_download_bundle: "ទាញយក .ZIP",
      st_blueprint: "រូបមន្ត (Blueprint)",
      st_prompts: "AI Prompts",
      st_generate: "ប្រើ Skill បង្កើតវីដេអូ",
      st_edit: "កែសម្រួល",
      packs_title: "គម្រោងវីដេអូដែលបានបង្កើត",
      packs_sub: "Scripts, Storyboards និង AI Prompts ទាំងអស់ដែលអ្នកបានបង្កើតចេញពី Skill របស់អ្នក។",
      packs_empty: "មិនទាន់មានគម្រោងវីដេអូនៅឡើយទេ។ សូមជ្រើសរើស Skill ណាមួយ ហើយចុច «ប្រើ Skill បង្កើតវីដេអូ»។",
      btn_open_library: "ទៅបណ្ណាល័យ Skill",
      settings_title: "ការកំណត់ AI & ឧបករណ៍វិភាគ",
      settings_sub: "កម្មវិធីអាចប្រើបានភ្លាមៗដោយមិនចាំបាច់ API Key។ បន្ថែម Gemini API Key ដើម្បីបើកការវិភាគវីដេអូកម្រិតខ្ពស់ដោយ AI។",
      set_gemini_title: "Gemini AI API Key (ស្រេចចិត្ត)",
      set_gemini_note: "Key ត្រូវបានរក្សាទុកតែក្នុង Browser (localStorage) របស់អ្នកប៉ុណ្ណោះ មិនត្រូវបានសរសេរទុកលើ Server ទេ។",
      lbl_ai_model: "AI Model",
      btn_save_key: "រក្សាទុក",
      btn_test_key: "សាកល្បង Key",
      btn_clear_key: "លុប Key",
      set_diag_title: "ស្ថានភាពឧបករណ៍ប្រព័ន្ធ",
      set_local_tip_title: "គន្លឹះប្រើប្រាស់លីង Facebook / YouTube / TikTok៖",
      set_local_tip_body: "នៅពេលតម្លើងកម្មវិធីនេះលើកុំព្យូទ័រផ្ទាល់ខ្លួន សូមតម្លើង <code>yt-dlp</code> និង <code>ffmpeg</code> ដើម្បីទាញយក Metadata និង Keyframes ពីលីងសង្គមបានពេញលេញបំផុត។",
    },
    en: {
      nav_extract: "Extract Video",
      nav_library: "Skill Library",
      nav_packs: "Video Projects",
      nav_settings: "Settings",
      hero_title: "Turn any video into a reusable Video Skill",
      hero_sub: "Paste a YouTube, TikTok, or Facebook link — or drop a video file — to extract its Blueprint, AI Prompts, <code>SKILL.md</code>, and generate new videos right away.",
      tab_url: "Paste Video Link",
      tab_upload: "Upload Video File",
      hint_auto_detect: "Auto-detects platform",
      lbl_title_opt: "Skill Title (optional)",
      lbl_duration_opt: "Estimated Duration (sec)",
      lbl_notes_opt: "Notes / Transcript / Style Details (optional)",
      lbl_video_style: "Video Type / Visual Style",
      lbl_target_plat: "Target Platform",
      btn_extract_skill: "Extract Skill Now",
      drop_title: "Drop a video file here or click to browse",
      drop_sub: "MP4, MOV, WebM — Extracts real keyframes, duration, aspect ratio, and color palette directly in your browser",
      btn_choose_video: "Choose Video",
      btn_change_file: "Change Video",
      prog_1: "Reading video info",
      prog_2: "Extracting structure & hook",
      prog_3: "Writing AI prompts",
      prog_4: "Building SKILL.md",
      sample_heading: "Try a Sample Skill",
      sample_sub: "Click any skill below to inspect its Blueprint, AI Prompts, SKILL.md, and test generating a new video.",
      btn_view_library: "View all →",
      library_title: "Your Skill Library",
      library_sub: "Every extracted video style is saved here so you can reuse it across new video ideas anytime.",
      btn_new_extract: "+ Extract New Video",
      lib_empty: "No matching skills found.",
      btn_back: "Back",
      btn_download_bundle: "Download .ZIP",
      st_blueprint: "Blueprint",
      st_prompts: "AI Prompts",
      st_generate: "Use Skill Generator",
      st_edit: "Edit Skill",
      packs_title: "Generated Video Projects",
      packs_sub: "All scripts, storyboards, and AI prompts generated from your saved Skills.",
      packs_empty: "No generated projects yet. Open any Skill and click \"Use Skill Generator\".",
      btn_open_library: "Open Skill Library",
      settings_title: "AI Settings & Diagnostics",
      settings_sub: "Works right away without an API key. Add a Gemini API Key to unlock deep multimodal AI video analysis.",
      set_gemini_title: "Gemini AI API Key (optional)",
      set_gemini_note: "Your key stays in browser localStorage only and is never stored on disk by the server.",
      lbl_ai_model: "AI Model",
      btn_save_key: "Save Key",
      btn_test_key: "Test Key",
      btn_clear_key: "Clear Key",
      set_diag_title: "Backend Tool Status",
      set_local_tip_title: "Tip for Facebook / YouTube / TikTok links:",
      set_local_tip_body: "When running locally, install <code>yt-dlp</code> and <code>ffmpeg</code> for full link metadata, subtitles, and frame downloads.",
    },
  };

  const DEFAULT_STYLES = [
    { id: "3d_animation", icon: "🧊", label_km: "3D មានចលនា (Pixar / Blender)", label_en: "3D Animation" },
    { id: "2d_cartoon", icon: "🎨", label_km: "គំនូរជីវចល 2D / Anime", label_en: "2D Cartoon / Anime" },
    { id: "whiteboard_sketch", icon: "✏️", label_km: "គំនូរដៃ / ចរចរ / Whiteboard", label_en: "Whiteboard / Hand-Drawn Sketch" },
    { id: "stick_doodle", icon: "🖍️", label_km: "គំនូរមនុស្សដំបង / Doodle", label_en: "Stick Figure / Doodle" },
    { id: "motion_graphics", icon: "✨", label_km: "Motion Graphics / Infographic", label_en: "Motion Graphics / Infographic" },
    { id: "claymation", icon: "🧱", label_km: "តុក្កតាដីឥដ្ឋ / Stop-Motion", label_en: "Claymation / Stop-Motion" },
    { id: "isometric_3d", icon: "🎮", label_km: "3D ហ្គេម / Isometric / Low-Poly", label_en: "Isometric / Low-Poly 3D" },
    { id: "ai_cinema", icon: "🎬", label_km: "ភាពយន្ត AI ដូចពិត (Realistic AI)", label_en: "Cinematic AI Realism" },
    { id: "live_action", icon: "📹", label_km: "វីដេអូថតផ្ទាល់ / មនុស្សពិត", label_en: "Live-Action / Real Footage" },
    { id: "talking_head", icon: "🎙️", label_km: "Talking Head / ពន្យល់មុខកាមេរ៉ា", label_en: "Talking Head / Presenter" },
  ];

  const state = {
    lang: localStorage.getItem("vs_lang") || "km",
    geminiKey: localStorage.getItem("vs_gemini_key") || "",
    geminiModel: localStorage.getItem("vs_gemini_model") || "gemini-2.5-flash",
    styles: DEFAULT_STYLES,
    skills: [],
    packs: [],
    health: null,
    activeView: "extract",
    activeSkill: null,
    activeSkillMd: "",
    activeSubtab: "blueprint",
    activePromptModel: "veo",
    libPlatform: "all",
    libSearch: "",
    lastGeneratedPack: null,
    uploadPayload: null,
  };

  function getStyle(styleId) {
    return (
      state.styles.find((st) => st.id === styleId) ||
      DEFAULT_STYLES.find((st) => st.id === "live_action")
    );
  }

  function styleOptionsHtml(selectedId) {
    return state.styles
      .map(
        (st) =>
          `<option value="${esc(st.id)}" ${st.id === selectedId ? "selected" : ""}>${esc(st.icon)} ${esc(
            state.lang === "en" ? st.label_en : st.label_km
          )}</option>`
      )
      .join("");
  }

  function styleSourceLabel(source) {
    if (source === "user_selected") return state.lang === "km" ? "ជ្រើសរើសដោយអ្នកប្រើ" : "User selected";
    if (source === "gemini_ai") return "Gemini AI Vision";
    if (source === "preset") return state.lang === "km" ? "គំរូ Studio Preset" : "Studio Preset";
    return state.lang === "km" ? "ស្គាល់ដោយស្វ័យប្រវត្តិ" : "Auto-detected";
  }

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMMSS(sec) {
    const total = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function toast(message, isError = false) {
    const region = $("#toast-region");
    const el = document.createElement("div");
    el.className = `toast${isError ? " error" : ""}`;
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 200ms";
      setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  async function copyText(text, label = "Copied") {
    try {
      await navigator.clipboard.writeText(text);
      toast(`✓ ${label}`);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast(`✓ ${label}`);
    }
  }

  function apiHeaders(extra = {}) {
    const h = { ...extra };
    if (state.geminiKey) h["X-Gemini-Key"] = state.geminiKey;
    return h;
  }

  function detectPlatformClient(url) {
    const lower = (url || "").toLowerCase();
    if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
    if (lower.includes("tiktok.com")) return "tiktok";
    if (lower.includes("facebook.com") || lower.includes("fb.watch") || lower.includes("fb.com")) return "facebook";
    if (lower.includes("instagram.com")) return "instagram";
    return lower.startsWith("http") ? "other" : "";
  }

  function applyI18n() {
    const dict = I18N[state.lang] || I18N.km;
    $$("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.innerHTML = dict[key];
    });
    $("#btn-lang-toggle").textContent = state.lang === "km" ? "ខ្មែរ / EN" : "EN / ខ្មែរ";
    updateEngineStatusUI();
  }

  function updateEngineStatusUI() {
    const hasEnv = Boolean(state.health?.tools?.gemini_env_configured);
    const aiReady = Boolean(state.geminiKey) || hasEnv;
    $("#engine-dot").classList.toggle("ai-ready", aiReady);
    $("#engine-label").textContent = aiReady
      ? `Gemini AI · ${state.geminiModel.replace("gemini-", "")}`
      : state.lang === "km" ? "Local Studio" : "Local Studio";

    const cap = aiReady
      ? (state.lang === "km" ? `⚡ ដំណើរការដោយ ${state.geminiModel} (Multimodal AI)` : `⚡ Powered by ${state.geminiModel}`)
      : (state.lang === "km" ? "💡 ដំណើរការភ្លាមៗ (Local Engine) — បន្ថែម Gemini Key ក្នុងការកំណត់សម្រាប់ AI ស៊ីជម្រៅ" : "💡 Local Engine active — add Gemini Key in Settings for deep AI");
    $("#url-mode-caption").textContent = cap;
    $("#upload-mode-caption").textContent = cap;
  }

  function switchView(viewName) {
    state.activeView = viewName;
    $$(".view").forEach((v) => v.classList.remove("active"));
    $(`#view-${viewName}`)?.classList.add("active");
    $$(".nav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewName || (viewName === "detail" && b.dataset.view === "library"));
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (viewName === "library") renderLibrary();
    if (viewName === "packs") loadAndRenderPacks();
    if (viewName === "settings") renderDiagnostics();
  }

  /* ==================== DATA LOADING ==================== */
  async function loadHealth() {
    try {
      const res = await fetch("/api/health");
      state.health = await res.json();
      updateEngineStatusUI();
    } catch {
      // ignore silently
    }
  }

  async function loadSkills() {
    const res = await fetch("/api/skills");
    const data = await res.json();
    state.skills = data.skills || [];
    $("#nav-skills-count").textContent = state.skills.length;
    renderHomeSamples();
    if (state.activeView === "library") renderLibrary();
  }

  async function loadAndRenderPacks() {
    const res = await fetch("/api/packs");
    const data = await res.json();
    state.packs = data.packs || [];
    const list = $("#packs-list");
    const empty = $("#packs-empty");
    if (!state.packs.length) {
      list.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");
    list.innerHTML = state.packs
      .map(
        (p) => `
      <div class="pack-row-card" data-pack-id="${esc(p.id)}">
        <div class="pack-row-head">
          <div>
            <h3>${esc(p.title)}</h3>
            <div class="preview-specs">${esc(p.skill_title)} · ${esc(String(p.platform).toUpperCase())} · ${esc(p.aspect_ratio)} · ${formatMMSS(p.duration_sec)} · ${esc(p.generation_mode)}</div>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary btn-sm" data-pack-toggle="${esc(p.id)}">${state.lang === "km" ? "បើកមើល Script" : "Inspect Script"}</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-pack-delete="${esc(p.id)}">${state.lang === "km" ? "លុប" : "Delete"}</button>
          </div>
        </div>
        <div class="pack-row-body hidden" id="pack-body-${esc(p.id)}">
          ${renderGeneratedPackMarkup(p)}
        </div>
      </div>`
      )
      .join("");

    list.querySelectorAll("[data-pack-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const body = $(`#pack-body-${btn.dataset.packToggle}`);
        body.classList.toggle("hidden");
        bindPackCopyButtons(body);
      });
    });
    list.querySelectorAll("[data-pack-delete]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await fetch(`/api/packs/${encodeURIComponent(btn.dataset.packDelete)}`, { method: "DELETE" });
        toast(state.lang === "km" ? "បានលុបគម្រោង" : "Project deleted");
        loadAndRenderPacks();
      });
    });
  }

  /* ==================== SKILL CARDS ==================== */
  function skillCardHTML(s) {
    const m = s.metrics || {};
    const vStyle = getStyle(s.visual_type);
    const title = state.lang === "en" && s.title_en ? s.title_en : s.title;
    const summary = state.lang === "en" && s.summary_en ? s.summary_en : s.summary;
    const thumb = s.thumbnail || "/assets/thumb_explainer.jpg";
    const plat = (s.platform || "other").toLowerCase();
    return `
      <article class="skill-card" data-open-skill="${esc(s.id)}">
        <div class="skill-thumb-wrap">
          <img src="${esc(thumb)}" alt="${esc(title)}" loading="lazy" />
          <div class="thumb-badge-row">
            <span class="plat-pill plat-${esc(plat)}" style="background:rgba(255,255,255,0.92)">${esc(plat.toUpperCase())}</span>
            <span class="thumb-pill">${esc(m.aspect_ratio || "9:16")} · ${formatMMSS(m.duration_sec || 35)}</span>
          </div>
        </div>
        <div class="skill-card-body">
          <span class="style-badge">${esc(vStyle.icon)} ${esc(state.lang === "en" ? vStyle.label_en : vStyle.label_km)}</span>
          <h3 class="skill-card-title">${esc(title)}</h3>
          <p class="skill-card-summary">${esc(summary)}</p>
          <div class="skill-card-meta">
            <span>${esc(m.avg_cut_sec || 2.5)}s/cut</span>
            <span>·</span>
            <span>${esc(s.category || "Video Skill")}</span>
          </div>
          <div class="skill-card-actions">
            <button type="button" class="btn btn-primary btn-sm" data-use-skill="${esc(s.id)}">${state.lang === "km" ? "ប្រើ Skill នេះ" : "Use Skill"}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-inspect-skill="${esc(s.id)}">${state.lang === "km" ? "មើល Blueprint" : "Inspect"}</button>
          </div>
        </div>
      </article>
    `;
  }

  function bindSkillCardEvents(container) {
    container.querySelectorAll("[data-open-skill]").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        openSkillDetail(card.dataset.openSkill, "blueprint");
      });
    });
    container.querySelectorAll("[data-use-skill]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openSkillDetail(btn.dataset.useSkill, "generate");
      });
    });
    container.querySelectorAll("[data-inspect-skill]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openSkillDetail(btn.dataset.inspectSkill, "blueprint");
      });
    });
  }

  function renderHomeSamples() {
    const grid = $("#home-sample-grid");
    const samples = state.skills.slice(0, 4);
    grid.innerHTML = samples.map(skillCardHTML).join("");
    bindSkillCardEvents(grid);
  }

  function renderLibrary() {
    const grid = $("#library-grid");
    const empty = $("#library-empty");
    const q = state.libSearch.trim().toLowerCase();
    const filtered = state.skills.filter((s) => {
      const okPlat = state.libPlatform === "all" || (s.platform || "").toLowerCase() === state.libPlatform;
      if (!okPlat) return false;
      if (!q) return true;
      const vStyle = getStyle(s.visual_type);
      return `${s.title} ${s.title_en} ${s.summary} ${s.category} ${s.visual_type || ""} ${vStyle.label_km} ${vStyle.label_en} ${(s.tags || []).join(" ")}`.toLowerCase().includes(q);
    });
    if (!filtered.length) {
      grid.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");
    grid.innerHTML = filtered.map(skillCardHTML).join("");
    bindSkillCardEvents(grid);
  }

  /* ==================== PROGRESS STEPPER ==================== */
  let progressTimer = null;
  function startProgress() {
    const rail = $("#extract-progress");
    rail.classList.remove("hidden");
    const steps = $$("#extract-progress .p-step");
    steps.forEach((el) => el.classList.remove("active", "done"));
    let idx = 0;
    steps[0]?.classList.add("active");
    clearInterval(progressTimer);
    progressTimer = setInterval(() => {
      if (idx < steps.length - 1) {
        steps[idx].classList.remove("active");
        steps[idx].classList.add("done");
        idx++;
        steps[idx].classList.add("active");
      }
    }, 650);
  }

  function finishProgress() {
    clearInterval(progressTimer);
    $$("#extract-progress .p-step").forEach((el) => {
      el.classList.remove("active");
      el.classList.add("done");
    });
    setTimeout(() => $("#extract-progress").classList.add("hidden"), 450);
  }

  function failProgress() {
    clearInterval(progressTimer);
    $("#extract-progress").classList.add("hidden");
  }

  /* ==================== BROWSER VIDEO FRAME & PALETTE EXTRACTOR ==================== */
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  }

  function extractDominantColors(canvasSamples) {
    const buckets = new Map();
    for (const imgData of canvasSamples) {
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4 * 12) {
        const r = Math.round(data[i] / 28) * 28;
        const g = Math.round(data[i + 1] / 28) * 28;
        const b = Math.round(data[i + 2] / 28) * 28;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < 12 || lum > 248) continue;
        const key = `${r},${g},${b}`;
        buckets.set(key, (buckets.get(key) || 0) + 1);
      }
    }
    const sorted = Array.from(buckets.entries()).sort((a, b) => b[1] - a[1]);
    const picked = [];
    for (const [key] of sorted) {
      const [r, g, b] = key.split(",").map(Number);
      const tooClose = picked.some(([pr, pg, pb]) => Math.hypot(r - pr, g - pg, b - pb) < 58);
      if (!tooClose) picked.push([r, g, b]);
      if (picked.length >= 5) break;
    }
    return picked.map(([r, g, b]) => rgbToHex(r, g, b));
  }

  async function inspectLocalVideoFile(file) {
    const objUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.src = objUrl;

    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Browser metadata read timed out.")), 6000);
        video.onloadedmetadata = () => { clearTimeout(timer); resolve(); };
        video.onerror = () => { clearTimeout(timer); reject(new Error("Could not decode video file in browser.")); };
        video.load();
      });

      const duration = Number(video.duration) || 0;
      const width = video.videoWidth || null;
      const height = video.videoHeight || null;
      const sampleRatios = [0.06, 0.22, 0.4, 0.58, 0.76, 0.92];
      const frames = [];
      const canvasSamples = [];
      const motionDiffs = [];

      if (duration > 0 && isFinite(duration)) {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const targetW = 420;
        const targetH = width && height ? Math.max(180, Math.round((height / width) * targetW)) : 236;
        canvas.width = targetW;
        canvas.height = targetH;

        let prevData = null;
        for (const ratio of sampleRatios) {
          const t = Math.max(0.05, Math.min(Math.max(0.1, duration - 0.1), duration * ratio));
          const seekedOk = await new Promise((resolve) => {
            const timer = setTimeout(() => {
              video.removeEventListener("seeked", onSeeked);
              resolve(false);
            }, 2500);
            const onSeeked = () => {
              clearTimeout(timer);
              video.removeEventListener("seeked", onSeeked);
              resolve(true);
            };
            video.addEventListener("seeked", onSeeked);
            try {
              video.currentTime = t;
            } catch {
              clearTimeout(timer);
              video.removeEventListener("seeked", onSeeked);
              resolve(false);
            }
          });
          if (!seekedOk) continue;
          try {
            ctx.drawImage(video, 0, 0, targetW, targetH);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
            frames.push(dataUrl);
            const imgData = ctx.getImageData(0, 0, targetW, targetH);
            canvasSamples.push(imgData);

            if (prevData) {
              let diffSum = 0;
              let count = 0;
              for (let i = 0; i < imgData.data.length; i += 4 * 40) {
                diffSum += Math.abs(imgData.data[i] - prevData[i]) + Math.abs(imgData.data[i + 1] - prevData[i + 1]);
                count++;
              }
              motionDiffs.push(diffSum / Math.max(1, count));
            }
            prevData = imgData.data;
          } catch {
            continue;
          }
        }
      }

      const avgDiff = motionDiffs.length ? motionDiffs.reduce((a, b) => a + b, 0) / motionDiffs.length : 45;
      const estAvgCut = avgDiff > 75 ? 2.0 : avgDiff > 45 ? 3.2 : 4.8;
      const palette = extractDominantColors(canvasSamples);

      // Auto-select matching platform based on aspect ratio
      if (width && height) {
        const r = width / height;
        if (r < 0.85) $("#input-upload-platform").value = "tiktok";
        else if (r > 1.35) $("#input-upload-platform").value = "youtube";
      }

      return {
        filename: file.name,
        duration_sec: Math.round(duration * 10) / 10,
        width,
        height,
        fps: 30,
        avg_cut_sec: estAvgCut,
        palette,
        frames_data_urls: frames,
      };
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }

  /* ==================== SKILL DETAIL STUDIO ==================== */
  async function openSkillDetail(skillId, subtab = "blueprint") {
    try {
      const res = await fetch(`/api/skills/${encodeURIComponent(skillId)}`);
      if (!res.ok) throw new Error("Skill not found");
      const data = await res.json();
      state.activeSkill = data.skill;
      state.activeSkillMd = data.skill_md;
      state.activeSubtab = subtab;
      state.lastGeneratedPack = null;
      renderDetailHeader();
      switchSubtab(subtab);
      switchView("detail");
    } catch (err) {
      toast(err.message || "Failed to load skill", true);
    }
  }

  function renderDetailHeader() {
    const s = state.activeSkill;
    if (!s) return;
    const m = s.metrics || {};
    const vStyle = getStyle(s.visual_type);
    const title = state.lang === "en" && s.title_en ? s.title_en : s.title;
    const summary = state.lang === "en" && s.summary_en ? s.summary_en : s.summary;
    const isAi = s.analysis_mode === "gemini_ai";
    const modeLabel = isAi
      ? "Gemini AI Vision"
      : s.analysis_mode === "local_frames"
      ? "Real Frame Extraction"
      : s.analysis_mode === "template"
      ? "Curated Studio Preset"
      : "Local Smart Engine";

    $("#detail-header-card").innerHTML = `
      <div class="detail-hero-media">
        <img src="${esc(s.thumbnail || "/assets/thumb_explainer.jpg")}" alt="${esc(title)}" />
      </div>
      <div class="detail-hero-info">
        <div>
          <div class="detail-badges">
            <span class="plat-pill plat-${esc(s.platform || "other")}">${esc(String(s.platform || "video").toUpperCase())}</span>
            <span class="mode-badge ${isAi ? "mode-ai" : "mode-local"}">${esc(modeLabel)}</span>
            <span class="tag-chip">${esc(s.category || "Video Skill")}</span>
          </div>
          <h2>${esc(title)}</h2>
          <div class="style-callout">
            <div class="style-callout-icon">${esc(vStyle.icon)}</div>
            <div>
              <div class="style-callout-label">${state.lang === "km" ? "ប្រភេទវីដេអូនៃ Skill នេះ (Video Type)" : "Video Type / Visual Style"}</div>
              <div class="style-callout-val">${esc(state.lang === "en" ? vStyle.label_en : vStyle.label_km)}</div>
              <div class="style-callout-sub">${esc(styleSourceLabel(s.visual_type_source))} · ${esc(vStyle.label_en)}</div>
            </div>
          </div>
          <p class="section-desc">${esc(summary)}</p>
        </div>

        ${s.analysis_note ? `<div class="detail-note-line">${esc(s.analysis_note)}</div>` : ""}

        <div class="metrics-strip">
          <div class="metric-item"><span class="metric-label">Aspect</span><span class="metric-val">${esc(m.aspect_ratio || "9:16")}</span></div>
          <div class="metric-item"><span class="metric-label">Duration</span><span class="metric-val">${formatMMSS(m.duration_sec || 35)}</span></div>
          <div class="metric-item"><span class="metric-label">Avg Cut</span><span class="metric-val">${esc(m.avg_cut_sec || 2.5)}s</span></div>
          <div class="metric-item"><span class="metric-label">BPM</span><span class="metric-val">${esc(m.bpm_target || "110 BPM")}</span></div>
          <div class="metric-item"><span class="metric-label">FPS</span><span class="metric-val">${esc(m.fps || 30)}</span></div>
        </div>
      </div>
    `;
  }

  function switchSubtab(name) {
    state.activeSubtab = name;
    $$(".subtab-btn").forEach((b) => b.classList.toggle("active", b.dataset.subtab === name));
    if (name === "blueprint") renderBlueprintTab();
    else if (name === "prompts") renderPromptsTab();
    else if (name === "skillmd") renderSkillMdTab();
    else if (name === "generate") renderGenerateTab();
    else if (name === "edit") renderEditTab();
  }

  function renderBlueprintTab() {
    const s = state.activeSkill;
    const bp = s.blueprint || {};
    const vs = bp.visual_style || {};
    const au = bp.audio_style || {};
    const cs = bp.caption_style || {};
    const frames = s.frames || [];

    const framesBlock = frames.length
      ? `<div class="panel-card">
          <div class="panel-head"><h3>Extracted Keyframes</h3><span class="hint-text">${frames.length} frames</span></div>
          <div class="filmstrip">${frames.map((src, i) => `<img src="${esc(src)}" alt="Keyframe ${i + 1}" />`).join("")}</div>
        </div>`
      : "";

    const paletteHtml = (vs.palette || [])
      .map(
        (hex) => `<button type="button" class="swatch-chip" data-copy-hex="${esc(hex)}">
          <span class="swatch-dot" style="background:${esc(hex)}"></span>${esc(hex)}
        </button>`
      )
      .join("");

    $("#detail-tab-body").innerHTML = `
      <div class="blueprint-stack">
        ${framesBlock}

        <div class="panel-card">
          <div class="panel-head">
            <h3>${state.lang === "km" ? "រូបមន្ត Hook (0–3 វិនាទីដំបូង)" : "Hook Formula (0–3s)"}</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-hooks">Copy Hooks</button>
          </div>
          <div class="hook-formula-box">${esc(bp.hook_formula || "")}</div>
          <ul class="clean-list">
            ${(bp.hook_examples || []).map((h) => `<li>${esc(h)}</li>`).join("")}
          </ul>
        </div>

        <div class="panel-card">
          <div class="panel-head">
            <h3>${state.lang === "km" ? "រចនាសម្ព័ន្ធវីដេអូតាមពេលវេលា (Timestamped Blueprint)" : "Timestamped Beat Structure"}</h3>
          </div>
          <div class="table-scroll">
            <table class="blueprint-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Stage</th>
                  <th>Goal</th>
                  <th>Camera / Visual</th>
                  <th>Text Overlay</th>
                  <th>SFX</th>
                </tr>
              </thead>
              <tbody>
                ${(bp.structure || [])
                  .map(
                    (b) => `<tr>
                      <td><span class="time-code">${esc(b.time)}</span></td>
                      <td><strong>${esc(b.stage)}</strong></td>
                      <td>${esc(b.goal)}</td>
                      <td>${esc(b.camera)}</td>
                      <td>${esc(b.text_overlay)}</td>
                      <td>${esc(b.sfx)}</td>
                    </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="two-col-grid">
          <div class="panel-card">
            <div class="panel-head"><h3>${state.lang === "km" ? "ស្ទីលរូបភាព & ពណ៌" : "Visual & Color System"}</h3></div>
            <dl class="kv-list">
              <div class="kv-row"><dt>Lighting</dt><dd>${esc(vs.lighting || "")}</dd></div>
              <div class="kv-row"><dt>Color Grade</dt><dd>${esc(vs.color_grade || "")}</dd></div>
              <div class="kv-row"><dt>Framing & Safe Zone</dt><dd>${esc(vs.framing || "")}</dd></div>
              <div class="kv-row"><dt>Transitions</dt><dd>${esc(vs.transitions || "")}</dd></div>
              <div class="kv-row"><dt>Palette (click to copy)</dt><dd><div class="palette-inline" style="margin-top:0.35rem">${paletteHtml}</div></dd></div>
            </dl>
          </div>
          <div class="panel-card">
            <div class="panel-head"><h3>${state.lang === "km" ? "សម្លេង, ភ្លេង & អក្សររត់" : "Audio, Music & Captions"}</h3></div>
            <dl class="kv-list">
              <div class="kv-row"><dt>Voiceover</dt><dd>${esc(au.voiceover || "")}</dd></div>
              <div class="kv-row"><dt>Music Bed</dt><dd>${esc(au.music || "")}</dd></div>
              <div class="kv-row"><dt>SFX Palette</dt><dd>${esc((au.sfx_palette || []).join(" · "))}</dd></div>
              <div class="kv-row"><dt>Caption Font</dt><dd>${esc(cs.font || "")}</dd></div>
              <div class="kv-row"><dt>Placement & Motion</dt><dd>${esc(cs.placement || "")} — ${esc(cs.animation || "")}</dd></div>
            </dl>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-head"><h3>${state.lang === "km" ? "បញ្ជីត្រួតពិនិត្យកាត់ត (CapCut / Premiere)" : "Editing Checklist"}</h3></div>
          <ul class="clean-list">
            ${(bp.editing_recipe || []).map((tip) => `<li>${esc(tip)}</li>`).join("")}
          </ul>
        </div>
      </div>
    `;

    $("#btn-copy-hooks")?.addEventListener("click", () => {
      copyText((bp.hook_examples || []).join("\n"), "Copied hooks");
    });
    $("#detail-tab-body").querySelectorAll("[data-copy-hex]").forEach((btn) => {
      btn.addEventListener("click", () => copyText(btn.dataset.copyHex, `Copied ${btn.dataset.copyHex}`));
    });
  }

  function renderPromptsTab() {
    const s = state.activeSkill;
    const pr = s.prompts || {};
    const m = state.activePromptModel;

    $("#detail-tab-body").innerHTML = `
      <div class="blueprint-stack">
        <div class="prompt-card">
          <div class="panel-head">
            <h3>Master Style Anchor Prompt</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-master">Copy</button>
          </div>
          <div class="prompt-text-box">${esc(pr.master_style || "")}</div>
        </div>

        <div class="prompt-card">
          <div class="panel-head">
            <h3>Thumbnail / Cover Image Prompt</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-thumb">Copy</button>
          </div>
          <div class="prompt-text-box">${esc(pr.thumbnail_prompt || "")}</div>
        </div>

        <div class="panel-card">
          <div class="panel-head">
            <h3>Scene-by-Scene AI Video Prompts</h3>
            <div class="model-switch">
              <button type="button" class="model-btn ${m === "veo" ? "active" : ""}" data-pm="veo">Veo 3</button>
              <button type="button" class="model-btn ${m === "kling" ? "active" : ""}" data-pm="kling">Kling</button>
              <button type="button" class="model-btn ${m === "runway" ? "active" : ""}" data-pm="runway">Runway</button>
            </div>
          </div>
          <div class="blueprint-stack" style="gap:0.85rem">
            ${(pr.scene_prompts || [])
              .map(
                (sp, i) => `
              <div class="scene-card">
                <div class="scene-head">
                  <strong>${esc(sp.scene)} <span class="time-code">(${esc(sp.duration)})</span></strong>
                  <button type="button" class="btn btn-ghost btn-sm" data-copy-scene="${i}">Copy ${esc(m.toUpperCase())}</button>
                </div>
                <div class="prompt-text-box">${esc(sp[m] || sp.veo || "")}</div>
              </div>`
              )
              .join("")}
          </div>
        </div>

        <div class="prompt-card">
          <div class="panel-head">
            <h3>CapCut / Editing Preset Recipe</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-capcut">Copy</button>
          </div>
          <div class="prompt-text-box">${esc(pr.capcut_preset || "")}</div>
        </div>
      </div>
    `;

    $("#btn-copy-master")?.addEventListener("click", () => copyText(pr.master_style || "", "Copied master prompt"));
    $("#btn-copy-thumb")?.addEventListener("click", () => copyText(pr.thumbnail_prompt || "", "Copied thumbnail prompt"));
    $("#btn-copy-capcut")?.addEventListener("click", () => copyText(pr.capcut_preset || "", "Copied CapCut preset"));
    $("#detail-tab-body").querySelectorAll("[data-pm]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activePromptModel = btn.dataset.pm;
        renderPromptsTab();
      });
    });
    $("#detail-tab-body").querySelectorAll("[data-copy-scene]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sp = pr.scene_prompts[Number(btn.dataset.copyScene)];
        copyText(sp[state.activePromptModel] || sp.veo || "", "Copied scene prompt");
      });
    });
  }

  function renderSkillMdTab() {
    $("#detail-tab-body").innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h3>Agent <code>SKILL.md</code></h3>
            <p class="section-desc">${state.lang === "km" ? "អាច Copy ឬ Download ដាក់ប្រើផ្ទាល់ក្នុង Antigravity, Claude Skills, ChatGPT Projects ឬ AI Agent ណាមួយ។" : "Ready for Antigravity, Claude Skills, ChatGPT Projects, or any AI agent."}</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-skillmd">Copy SKILL.md</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-dl-skillmd">Download .md</button>
          </div>
        </div>
        <pre class="code-surface">${esc(state.activeSkillMd)}</pre>
      </div>
    `;
    $("#btn-copy-skillmd")?.addEventListener("click", () => copyText(state.activeSkillMd, "Copied SKILL.md"));
    $("#btn-dl-skillmd")?.addEventListener("click", () => {
      window.location.href = `/api/skills/${encodeURIComponent(state.activeSkill.id)}/export/md`;
    });
  }

  function renderGenerateTab() {
    const s = state.activeSkill;
    const m = s.metrics || {};

    $("#detail-tab-body").innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h3>${state.lang === "km" ? "យក Skill នេះទៅបង្កើតវីដេអូថ្មី" : "Generate a New Video Using This Skill"}</h3>
            <p class="section-desc">${state.lang === "km" ? "គ្រាន់តែបញ្ចូលប្រធានបទថ្មី ប្រព័ន្ធនឹងបង្កើត Hooks, Script, Storyboard, AI Video Prompts និង Caption តាមរូបមន្ត Skill នេះភ្លាមៗ។" : "Enter a new topic and generate hooks, script, storyboard, AI video prompts, and social caption following this skill."}</p>
          </div>
        </div>
        <form id="form-generate-video">
          <div class="field-group">
            <label for="gen-topic">${state.lang === "km" ? "ប្រធានបទ / ផលិតផល / សាច់រឿងថ្មី *" : "New Video Topic / Product / Story *"}</label>
            <input type="text" id="gen-topic" class="text-input" placeholder="${state.lang === "km" ? "ឧ. ហាងកាហ្វេទឹកដោះគោទឹកកកបែបខ្មែរ ឬ 5 គន្លឹះប្រើ AI លឿនជាងមុន" : "e.g., Iced palm sugar latte review or 5 AI tools for creators"}" required />
          </div>
          <div class="form-row-3">
            <div class="field-group">
              <label for="gen-platform">Platform</label>
              <select id="gen-platform" class="select-input">
                <option value="tiktok" ${s.platform === "tiktok" ? "selected" : ""}>TikTok (9:16)</option>
                <option value="facebook" ${s.platform === "facebook" ? "selected" : ""}>Facebook Reels (9:16)</option>
                <option value="youtube" ${s.platform === "youtube" ? "selected" : ""}>YouTube (16:9)</option>
                <option value="instagram" ${s.platform === "instagram" ? "selected" : ""}>Instagram Reels</option>
              </select>
            </div>
            <div class="field-group">
              <label for="gen-duration">${state.lang === "km" ? "រយៈពេល (វិនាទី)" : "Duration (sec)"}</label>
              <input type="number" id="gen-duration" class="text-input" min="10" max="1200" value="${esc(m.duration_sec || 35)}" />
            </div>
            <div class="field-group">
              <label for="gen-lang">${state.lang === "km" ? "ភាសា Script" : "Script Language"}</label>
              <select id="gen-lang" class="select-input">
                <option value="bilingual">ខ្មែរ + English Prompts</option>
                <option value="km">ភាសាខ្មែរ (Khmer)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>
          <div class="field-group">
            <label for="gen-style">${state.lang === "km" ? "ប្រភេទវីដេអូ / ស្ទីលដែលចង់បង្កើត (Video Type)" : "Output Video Type / Style"}</label>
            <select id="gen-style" class="select-input">
              ${styleOptionsHtml(s.visual_type || "live_action")}
            </select>
          </div>
          <div class="form-row-2">
            <div class="field-group">
              <label for="gen-tone">${state.lang === "km" ? "បរិយាកាស / ទឹកដម" : "Tone"}</label>
              <input type="text" id="gen-tone" class="text-input" value="Authentic & Engaging" />
            </div>
            <div class="field-group">
              <label for="gen-cta">Call to Action (CTA)</label>
              <input type="text" id="gen-cta" class="text-input" placeholder="${state.lang === "km" ? "ឧ. ចុចកន្ត្រកខាងក្រោម ឬ ឆាតសួរតម្លៃ" : "e.g., Comment below or tap link in bio"}" />
            </div>
          </div>
          <div class="form-actions">
            <span class="mode-caption">${state.geminiKey ? `⚡ Gemini (${state.geminiModel})` : "💡 Instant Skill Synthesis Engine"}</span>
            <button type="submit" class="btn btn-primary btn-lg" id="btn-run-generate">${state.lang === "km" ? "បង្កើតឈុតវីដេអូថ្មី" : "Generate Video Pack"}</button>
          </div>
        </form>
      </div>

      <div id="generated-pack-slot">
        ${state.lastGeneratedPack ? renderGeneratedPackMarkup(state.lastGeneratedPack) : ""}
      </div>
    `;

    bindPackCopyButtons($("#generated-pack-slot"));

    $("#form-generate-video").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = $("#btn-run-generate");
      const orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = state.lang === "km" ? "កំពុងបង្កើត..." : "Generating...";
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: apiHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            skill_id: state.activeSkill.id,
            topic: $("#gen-topic").value.trim(),
            platform: $("#gen-platform").value,
            visual_type: $("#gen-style").value,
            duration_sec: Number($("#gen-duration").value) || 35,
            language: $("#gen-lang").value,
            tone: $("#gen-tone").value.trim(),
            cta: $("#gen-cta").value.trim(),
            model: state.geminiModel,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Generation failed");
        state.lastGeneratedPack = data.pack;
        state.activeSkill = data.skill;
        $("#generated-pack-slot").innerHTML = renderGeneratedPackMarkup(data.pack);
        bindPackCopyButtons($("#generated-pack-slot"));
        toast(state.lang === "km" ? "✓ បង្កើតឈុតវីដេអូរួចរាល់!" : "✓ Video production pack ready!");
        $("#generated-pack-slot").scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) {
        toast(err.message || "Error generating video pack", true);
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    });
  }

  function renderGeneratedPackMarkup(pack) {
    const vStyle = getStyle(pack.visual_type);
    const typeLabel = pack.visual_type_label || `${vStyle.icon} ${vStyle.label_km}`;
    const scenesHtml = (pack.scenes || [])
      .map(
        (sc) => `
      <div class="scene-card">
        <div class="scene-head">
          <div>
            <strong>Scene ${esc(sc.scene_no)} · ${esc(sc.stage)}</strong>
            <span class="time-code" style="margin-left:0.5rem">${esc(sc.time)} (${esc(sc.duration_sec)}s)</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-copy-raw="${esc(sc.prompts?.veo || "")}">Copy Veo Prompt</button>
        </div>
        <div class="scene-vo">${esc(sc.voiceover || "")}</div>
        <div class="scene-meta-grid">
          <div><span>Visual / Camera</span>${esc(sc.visual_direction || "")}</div>
          <div><span>On-Screen Text</span>${esc(sc.text_overlay || "")}</div>
          <div><span>SFX</span>${esc(sc.sfx || "")}</div>
        </div>
        <div class="prompt-text-box" style="font-size:0.78rem">${esc(sc.prompts?.veo || "")}</div>
      </div>`
      )
      .join("");

    const fullMd = [
      `# ${pack.title}`,
      `Skill: ${pack.skill_title} | Video Type: ${typeLabel} | Platform: ${pack.platform} (${pack.aspect_ratio}) | Duration: ${pack.duration_sec}s`,
      `\n## Hooks\n${(pack.hooks || []).map((h, i) => `${i + 1}. ${h}`).join("\n")}`,
      `\n## Scenes & Script\n${(pack.scenes || [])
        .map(
          (s) =>
            `### Scene ${s.scene_no}: ${s.stage} (${s.time})\n- **VO:** ${s.voiceover}\n- **Visual:** ${s.visual_direction}\n- **Overlay:** ${s.text_overlay}\n- **SFX:** ${s.sfx}\n- **Veo Prompt:** ${s.prompts?.veo || ""}`
        )
        .join("\n\n")}`,
      `\n## Caption\n${pack.caption}`,
    ].join("\n");

    return `
      <div class="generated-pack-box">
        <div class="pack-banner">
          <div>
            <span class="style-badge" style="margin-bottom:0.4rem">${esc(typeLabel)}</span>
            <h3>${esc(pack.title)}</h3>
            <div class="muted">${esc(pack.aspect_ratio)} · ${formatMMSS(pack.duration_sec)} · ${esc(pack.generation_mode)}</div>
          </div>
          <div class="btn-row">
            <a class="btn btn-primary btn-sm" href="/api/packs/${encodeURIComponent(pack.id)}/export/srt" download>Download .SRT (CapCut)</a>
            <button type="button" class="btn btn-secondary btn-sm" data-copy-raw="${esc(fullMd)}">Copy Full Script (.md)</button>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-head"><h3>3 Hook Variations</h3></div>
          <ul class="clean-list">${(pack.hooks || []).map((h) => `<li><strong>${esc(h)}</strong></li>`).join("")}</ul>
        </div>

        <div class="panel-card">
          <div class="panel-head"><h3>Storyboard, Voiceover & AI Prompts</h3></div>
          <div class="blueprint-stack" style="gap:0.8rem">${scenesHtml}</div>
        </div>

        <div class="two-col-grid">
          <div class="panel-card">
            <div class="panel-head">
              <h3>Thumbnail Prompt</h3>
              <button type="button" class="btn btn-ghost btn-sm" data-copy-raw="${esc(pack.thumbnail_prompt || "")}">Copy</button>
            </div>
            <div class="prompt-text-box">${esc(pack.thumbnail_prompt || "")}</div>
          </div>
          <div class="panel-card">
            <div class="panel-head">
              <h3>Social Caption & Hashtags</h3>
              <button type="button" class="btn btn-ghost btn-sm" data-copy-raw="${esc(pack.caption || "")}">Copy</button>
            </div>
            <div class="prompt-text-box" style="font-family:var(--font-sans)">${esc(pack.caption || "")}</div>
            <div class="hashtag-row">${(pack.hashtags || []).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}</div>
          </div>
        </div>
      </div>
    `;
  }

  function bindPackCopyButtons(root) {
    if (!root) return;
    root.querySelectorAll("[data-copy-raw]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => copyText(btn.dataset.copyRaw, "Copied!"));
    });
  }

  function renderEditTab() {
    const s = state.activeSkill;
    const bp = s.blueprint || {};
    const pr = s.prompts || {};

    $("#detail-tab-body").innerHTML = `
      <form id="form-edit-skill" class="panel-card">
        <div class="panel-head">
          <h3>${state.lang === "km" ? "កែសម្រួល Skill" : "Edit Skill"}</h3>
          <button type="button" class="btn btn-danger-ghost btn-sm" id="btn-delete-skill">${state.lang === "km" ? "លុប Skill នេះ" : "Delete Skill"}</button>
        </div>
        <div class="form-row-2">
          <div class="field-group">
            <label for="edit-title">Khmer Title</label>
            <input id="edit-title" class="text-input" value="${esc(s.title || "")}" required />
          </div>
          <div class="field-group">
            <label for="edit-title-en">English Title</label>
            <input id="edit-title-en" class="text-input" value="${esc(s.title_en || "")}" />
          </div>
        </div>
        <div class="field-group">
          <label for="edit-style">${state.lang === "km" ? "ប្រភេទវីដេអូ / ស្ទីល (Video Type)" : "Video Type / Visual Style"}</label>
          <select id="edit-style" class="select-input">
            ${styleOptionsHtml(s.visual_type || "live_action")}
          </select>
        </div>
        <div class="field-group">
          <label for="edit-summary">Summary (Khmer)</label>
          <textarea id="edit-summary" class="text-area" rows="2">${esc(s.summary || "")}</textarea>
        </div>
        <div class="field-group">
          <label for="edit-hook">Hook Formula</label>
          <textarea id="edit-hook" class="text-area" rows="2">${esc(bp.hook_formula || "")}</textarea>
        </div>
        <div class="field-group">
          <label for="edit-master">Master Style Prompt</label>
          <textarea id="edit-master" class="text-area mono" rows="3">${esc(pr.master_style || "")}</textarea>
        </div>
        <div class="field-group">
          <label for="edit-capcut">CapCut Preset</label>
          <input id="edit-capcut" class="text-input mono" value="${esc(pr.capcut_preset || "")}" />
        </div>
        <div class="field-group">
          <label for="edit-tags">Tags (comma separated)</label>
          <input id="edit-tags" class="text-input" value="${esc((s.tags || []).join(", "))}" />
        </div>
        <div class="form-actions">
          <span></span>
          <button type="submit" class="btn btn-primary">${state.lang === "km" ? "រក្សាទុកការកែប្រែ" : "Save Changes"}</button>
        </div>
      </form>
    `;

    $("#form-edit-skill").addEventListener("submit", async (e) => {
      e.preventDefault();
      const updatedBp = { ...(s.blueprint || {}), hook_formula: $("#edit-hook").value.trim() };
      const updatedPr = {
        ...(s.prompts || {}),
        master_style: $("#edit-master").value.trim(),
        capcut_preset: $("#edit-capcut").value.trim(),
      };
      const newStyle = $("#edit-style").value;
      const res = await fetch(`/api/skills/${encodeURIComponent(s.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: $("#edit-title").value.trim(),
          title_en: $("#edit-title-en").value.trim(),
          visual_type: newStyle,
          visual_type_source: newStyle !== s.visual_type ? "user_selected" : (s.visual_type_source || "auto_detected"),
          summary: $("#edit-summary").value.trim(),
          blueprint: updatedBp,
          prompts: updatedPr,
          tags: $("#edit-tags").value.split(",").map((x) => x.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) return toast("Save failed", true);
      const data = await res.json();
      state.activeSkill = data.skill;
      state.activeSkillMd = data.skill_md;
      renderDetailHeader();
      await loadSkills();
      toast(state.lang === "km" ? "✓ បានរក្សាទុក Skill!" : "✓ Skill updated!");
    });

    $("#btn-delete-skill").addEventListener("click", async () => {
      if (!confirm(state.lang === "km" ? "តើអ្នកពិតជាចង់លុប Skill នេះមែនទេ?" : "Delete this skill?")) return;
      const res = await fetch(`/api/skills/${encodeURIComponent(s.id)}`, { method: "DELETE" });
      if (res.ok) {
        await loadSkills();
        switchView("library");
        toast(state.lang === "km" ? "បានលុប Skill" : "Skill deleted");
      }
    });
  }

  /* ==================== SETTINGS & DIAGNOSTICS ==================== */
  function renderDiagnostics() {
    $("#input-gemini-key").value = state.geminiKey;
    $("#select-gemini-model").value = state.geminiModel;
    const t = state.health?.tools || {};
    const items = [
      { label: "FastAPI Backend Server", on: true, text: "ONLINE" },
      { label: "Browser Keyframe Extractor", on: true, text: "READY" },
      { label: "yt-dlp (Social Link Downloader)", on: Boolean(t.yt_dlp), text: t.yt_dlp ? "INSTALLED" : "OPTIONAL" },
      { label: "ffmpeg / ffprobe", on: Boolean(t.ffmpeg), text: t.ffmpeg ? "INSTALLED" : "OPTIONAL" },
      { label: "Gemini AI Key (Browser or Env)", on: Boolean(state.geminiKey || t.gemini_env_configured), text: state.geminiKey || t.gemini_env_configured ? "ACTIVE" : "NOT SET" },
    ];
    $("#tool-diagnostics").innerHTML = items
      .map(
        (it) => `<div class="diag-item">
          <span>${esc(it.label)}</span>
          <span class="diag-status ${it.on ? "diag-on" : "diag-off"}">${esc(it.text)}</span>
        </div>`
      )
      .join("");
  }

  /* ==================== EVENT BINDINGS ==================== */
  function initEvents() {
    $("#btn-brand-home").addEventListener("click", () => switchView("extract"));
    $("#btn-see-all-skills").addEventListener("click", () => switchView("library"));
    $("#btn-lib-new").addEventListener("click", () => switchView("extract"));
    $("#btn-packs-go-lib").addEventListener("click", () => switchView("library"));
    $("#btn-back-library").addEventListener("click", () => switchView("library"));

    $$(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    $("#btn-lang-toggle").addEventListener("click", () => {
      state.lang = state.lang === "km" ? "en" : "km";
      localStorage.setItem("vs_lang", state.lang);
      applyI18n();
      renderHomeSamples();
      if (state.activeView === "library") renderLibrary();
      if (state.activeView === "detail") {
        renderDetailHeader();
        switchSubtab(state.activeSubtab);
      }
    });

    // Source tabs
    $$(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".seg-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        $("#form-analyze-url").classList.toggle("active", btn.dataset.source === "url");
        $("#form-analyze-upload").classList.toggle("active", btn.dataset.source === "upload");
      });
    });

    // URL live platform detection
    $("#input-video-url").addEventListener("input", (e) => {
      const plat = detectPlatformClient(e.target.value.trim());
      const chip = $("#detected-platform-chip");
      if (!plat) {
        chip.classList.add("hidden");
        return;
      }
      chip.classList.remove("hidden");
      chip.textContent = plat;
    });

    // Submit URL extraction
    $("#form-analyze-url").addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = $("#input-video-url").value.trim();
      if (!url) return;
      const btn = $("#btn-submit-url");
      btn.disabled = true;
      startProgress();
      try {
        const res = await fetch("/api/analyze/url", {
          method: "POST",
          headers: apiHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            url,
            title_hint: $("#input-url-title").value.trim(),
            notes: $("#input-url-notes").value.trim(),
            visual_type: $("#input-url-style")?.value || "auto",
            preferred_duration: Number($("#input-url-duration").value) || 0,
            model: state.geminiModel,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Failed to analyze link");
        finishProgress();
        await loadSkills();
        state.activeSkill = data.skill;
        state.activeSkillMd = data.skill_md;
        state.lastGeneratedPack = null;
        renderDetailHeader();
        switchSubtab("blueprint");
        switchView("detail");
        const vs = getStyle(data.skill.visual_type);
        toast(
          state.lang === "km"
            ? `✓ បំបែករួចរាល់! ប្រភេទ៖ ${vs.icon} ${vs.label_km}`
            : `✓ Extracted! Type: ${vs.icon} ${vs.label_en}`
        );
        $("#input-video-url").value = "";
        $("#input-url-title").value = "";
        $("#input-url-notes").value = "";
        if ($("#input-url-style")) $("#input-url-style").value = "auto";
        $("#detected-platform-chip").classList.add("hidden");
      } catch (err) {
        failProgress();
        toast(err.message || "Error analyzing URL", true);
      } finally {
        btn.disabled = false;
      }
    });

    // Dropzone & File Inspection (native <label for="input-video-file"> handles click/tap reliably on desktop & mobile)
    const dropzone = $("#video-dropzone");
    const dropIdle = $("#dropzone-idle");
    const dropLoading = $("#dropzone-loading");
    const dropPreview = $("#dropzone-preview");
    const fileInput = $("#input-video-file");

    dropIdle.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      const file = e.dataTransfer?.files?.[0];
      if (file) handleSelectedFile(file);
    });
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (file) handleSelectedFile(file);
    });
    $("#btn-clear-file").addEventListener("click", () => {
      state.uploadPayload = null;
      state.selectedRawFile = null;
      fileInput.value = "";
      dropPreview.classList.add("hidden");
      dropLoading.classList.add("hidden");
      dropIdle.classList.remove("hidden");
    });

    function formatBytes(bytes) {
      const n = Number(bytes) || 0;
      if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
      return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    }

    async function handleSelectedFile(file) {
      state.selectedRawFile = file;
      state.uploadPayload = null;
      dropIdle.classList.add("hidden");
      dropPreview.classList.add("hidden");
      dropLoading.classList.remove("hidden");
      $("#dropzone-loading-text").textContent =
        state.lang === "km"
          ? `កំពុងអាន «${file.name}» (${formatBytes(file.size)})...`
          : `Reading "${file.name}" (${formatBytes(file.size)})...`;

      try {
        const payload = await inspectLocalVideoFile(file);
        state.uploadPayload = payload;
        dropLoading.classList.add("hidden");
        dropPreview.classList.remove("hidden");
        $("#preview-file-name").textContent = payload.filename;
        $("#preview-file-specs").textContent = `${payload.width || "?"}×${payload.height || "?"} · ${formatMMSS(payload.duration_sec)} · ~${payload.avg_cut_sec}s cut est. · ${formatBytes(file.size)}`;
        $("#upload-filmstrip").innerHTML = (payload.frames_data_urls || [])
          .map((src, i) => `<img src="${src}" alt="Frame ${i + 1}" />`)
          .join("");
        $("#upload-palette").innerHTML = (payload.palette || [])
          .map((hex) => `<span class="swatch-chip"><span class="swatch-dot" style="background:${hex}"></span>${hex}</span>`)
          .join("");
        if (!$("#input-upload-title").value.trim()) {
          $("#input-upload-title").value = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
        }
        toast(
          payload.frames_data_urls?.length
            ? (state.lang === "km" ? "✓ ទាញ Keyframes និងពណ៌រួចរាល់!" : "✓ Keyframes & palette ready!")
            : (state.lang === "km" ? "✓ បានជ្រើសរើសវីដេអូ! ចុច «បំបែកជា Skill ឥឡូវ»។" : "✓ Video selected! Ready to extract.")
        );
      } catch (err) {
        // Fallback: still keep the file ready for direct server upload (/api/analyze/upload)
        dropLoading.classList.add("hidden");
        dropPreview.classList.remove("hidden");
        $("#preview-file-name").textContent = file.name;
        $("#preview-file-specs").textContent = `${formatBytes(file.size)} · ${
          state.lang === "km" ? "រួចរាល់សម្រាប់បញ្ជូនទៅវិភាគលើ Server" : "Ready for direct server upload"
        }`;
        $("#upload-filmstrip").innerHTML = "";
        $("#upload-palette").innerHTML = "";
        if (!$("#input-upload-title").value.trim()) {
          $("#input-upload-title").value = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
        }
        toast(
          state.lang === "km"
            ? "Browser មិនអាចទាញរូប Preview បានទេ — ប៉ុន្តែអាចចុច «បំបែកជា Skill ឥឡូវ» បាន!"
            : "Browser preview unavailable, but you can still submit for server analysis."
        );
      }
    }

    // Submit File Extraction
    $("#form-analyze-upload").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.uploadPayload && !state.selectedRawFile) {
        toast(state.lang === "km" ? "សូមជ្រើសរើសឯកសារវីដេអូជាមុនសិន" : "Please choose a video file first", true);
        return;
      }
      const btn = $("#btn-submit-upload");
      btn.disabled = true;
      startProgress();
      try {
        let res;
        if (state.uploadPayload) {
          res = await fetch("/api/analyze/frames", {
            method: "POST",
            headers: apiHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              ...state.uploadPayload,
              platform: $("#input-upload-platform").value,
              visual_type: $("#input-upload-style")?.value || "auto",
              title_hint: $("#input-upload-title").value.trim(),
              notes: $("#input-upload-notes").value.trim(),
              model: state.geminiModel,
            }),
          });
        } else {
          const fd = new FormData();
          fd.append("file", state.selectedRawFile);
          fd.append("platform", $("#input-upload-platform").value);
          fd.append("visual_type", $("#input-upload-style")?.value || "auto");
          fd.append("title_hint", $("#input-upload-title").value.trim());
          fd.append("notes", $("#input-upload-notes").value.trim());
          fd.append("model", state.geminiModel);
          res = await fetch("/api/analyze/upload", {
            method: "POST",
            headers: apiHeaders(),
            body: fd,
          });
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Upload analysis failed");
        finishProgress();
        await loadSkills();
        state.activeSkill = data.skill;
        state.activeSkillMd = data.skill_md;
        state.lastGeneratedPack = null;
        renderDetailHeader();
        switchSubtab("blueprint");
        switchView("detail");
        const vs = getStyle(data.skill.visual_type);
        toast(
          state.lang === "km"
            ? `✓ បំបែករួចរាល់! ប្រភេទ៖ ${vs.icon} ${vs.label_km}`
            : `✓ Extracted! Type: ${vs.icon} ${vs.label_en}`
        );
      } catch (err) {
        failProgress();
        toast(err.message || "Error analyzing video file", true);
      } finally {
        btn.disabled = false;
      }
    });

    // Library search & filters
    $("#input-lib-search").addEventListener("input", (e) => {
      state.libSearch = e.target.value;
      renderLibrary();
    });
    $("#lib-filter-pills").addEventListener("click", (e) => {
      const pill = e.target.closest(".filter-pill");
      if (!pill) return;
      $$("#lib-filter-pills .filter-pill").forEach((p) => p.classList.toggle("active", p === pill));
      state.libPlatform = pill.dataset.platform;
      renderLibrary();
    });

    // Detail subtabs & exports
    $$(".subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchSubtab(btn.dataset.subtab));
    });
    $("#btn-export-md").addEventListener("click", () => {
      if (state.activeSkill) window.location.href = `/api/skills/${encodeURIComponent(state.activeSkill.id)}/export/md`;
    });
    $("#btn-export-json").addEventListener("click", () => {
      if (state.activeSkill) window.location.href = `/api/skills/${encodeURIComponent(state.activeSkill.id)}/export/json`;
    });
    $("#btn-export-zip").addEventListener("click", () => {
      if (state.activeSkill) window.location.href = `/api/skills/${encodeURIComponent(state.activeSkill.id)}/export/zip`;
    });

    // Settings
    $("#btn-save-settings").addEventListener("click", () => {
      state.geminiKey = $("#input-gemini-key").value.trim();
      state.geminiModel = $("#select-gemini-model").value;
      localStorage.setItem("vs_gemini_key", state.geminiKey);
      localStorage.setItem("vs_gemini_model", state.geminiModel);
      updateEngineStatusUI();
      renderDiagnostics();
      toast(state.lang === "km" ? "✓ បានរក្សាទុកការកំណត់" : "✓ Settings saved");
    });

    $("#btn-clear-key").addEventListener("click", () => {
      state.geminiKey = "";
      localStorage.removeItem("vs_gemini_key");
      $("#input-gemini-key").value = "";
      updateEngineStatusUI();
      renderDiagnostics();
      $("#key-feedback").classList.add("hidden");
      toast(state.lang === "km" ? "បានលុប API Key" : "API Key cleared");
    });

    $("#btn-test-key").addEventListener("click", async () => {
      const key = $("#input-gemini-key").value.trim();
      const fb = $("#key-feedback");
      fb.classList.remove("hidden", "ok", "err");
      fb.textContent = "Testing...";
      try {
        const res = await fetch("/api/settings/test-key", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ api_key: key }),
        });
        const data = await res.json();
        fb.classList.add(data.ok ? "ok" : "err");
        fb.textContent = data.message || (data.ok ? "Connected!" : "Failed");
      } catch (err) {
        fb.classList.add("err");
        fb.textContent = String(err);
      }
    });
  }

  async function loadStyles() {
    try {
      const res = await fetch("/api/styles");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.styles) && data.styles.length) {
        state.styles = data.styles;
      }
    } catch {
      // keep DEFAULT_STYLES
    }
  }

  async function boot() {
    applyI18n();
    initEvents();
    await loadStyles();
    await Promise.all([loadHealth(), loadSkills()]);
  }

  boot();
})();
