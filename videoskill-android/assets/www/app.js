/* ============================================================================
   VideoSkill Studio Mobile — App Controller + Android Native Bridge
   ============================================================================ */
(() => {
  "use strict";

  const E = window.VideoSkillEngine;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const state = {
    lang: localStorage.getItem("vs_lang") || "km",
    apiKey: localStorage.getItem("vs_gemini_key") || "",
    model: localStorage.getItem("vs_gemini_model") || "gemini-2.5-flash",
    voice: localStorage.getItem("vs_tts_voice") || "Kore",
    skills: E.loadSkills(),
    packs: E.loadPacks(),
    activeSkill: null,
    activeTab: "blueprint",
    promptModel: "veo",
    filterPlat: "all",
    search: "",
    uploadData: null,
    lastPack: null,
  };

  function esc(v) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  async function copyOrShare(text, filename = "skill.md", shareMode = false) {
    if (shareMode && window.AndroidBridge?.shareText) {
      window.AndroidBridge.shareText(text, filename);
      return;
    }
    if (shareMode && navigator.share) {
      try { await navigator.share({ title: filename, text }); return; } catch { /* fallback copy */ }
    }
    try {
      await navigator.clipboard.writeText(text);
      toast("✓ បាន Copy រួចរាល់!");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast("✓ បាន Copy រួចរាល់!");
    }
  }

  function updateModePill() {
    $("#app-mode-pill").textContent = state.apiKey ? `Gemini AI · ${state.model.replace("gemini-", "")}` : "Offline Ready";
  }

  function go(view) {
    $$(".view").forEach((v) => v.classList.remove("active"));
    $(`#view-${view}`)?.classList.add("active");
    $$(".bnav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === view || (view === "detail" && b.dataset.view === "library"));
    });
    window.scrollTo({ top: 0 });
    if (view === "library") renderLibrary();
    if (view === "packs") renderPacks();
    if (view === "settings") {
      $("#set-key").value = state.apiKey;
      $("#set-model").value = state.model;
      if ($("#set-voice")) $("#set-voice").value = state.voice;
    }
  }

  function styleOptionsHtml(selectedId) {
    return (E.VIDEO_STYLES || [])
      .map((st) => `<option value="${esc(st.id)}" ${st.id === selectedId ? "selected" : ""}>${esc(st.icon)} ${esc(st.label_km)}</option>`)
      .join("");
  }

  function skillCard(s) {
    const m = s.metrics || {};
    const vStyle = E.getVideoStyle(s.visual_type || E.detectVisualType(`${s.title} ${s.category}`, s.platform));
    const title = state.lang === "en" && s.title_en ? s.title_en : s.title;
    const sum = state.lang === "en" && s.summary_en ? s.summary_en : s.summary;
    return `
      <article class="skill-card" data-open="${esc(s.id)}">
        <img src="${esc(s.thumbnail || "assets/thumb_explainer.jpg")}" alt="${esc(title)}" />
        <div class="skill-card-body">
          <div>
            <span class="style-badge" style="margin-bottom:0.25rem">${esc(vStyle.icon)} ${esc(state.lang === "en" ? vStyle.label_en : vStyle.label_km)}</span>
            <h3>${esc(title)}</h3>
            <p>${esc(sum)}</p>
          </div>
          <div class="skill-meta">
            <span class="tag">${esc(s.platform)}</span>
            <span class="tag">${esc(m.aspect_ratio || "9:16")}</span>
            <span>${E.formatMMSS(m.duration_sec || 35)}</span>
          </div>
        </div>
      </article>`;
  }

  function renderHome() {
    state.skills = E.loadSkills();
    const box = $("#home-skills");
    box.innerHTML = state.skills.slice(0, 4).map(skillCard).join("");
    box.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => openSkill(el.dataset.open, "blueprint")));
  }

  function renderLibrary() {
    state.skills = E.loadSkills();
    const q = state.search.toLowerCase();
    const items = state.skills.filter((s) => {
      if (state.filterPlat !== "all" && s.platform !== state.filterPlat) return false;
      if (!q) return true;
      const vStyle = E.getVideoStyle(s.visual_type || "");
      return `${s.title} ${s.title_en} ${s.summary} ${s.category} ${vStyle.label_km} ${vStyle.label_en}`.toLowerCase().includes(q);
    });
    const box = $("#lib-skills");
    box.innerHTML = items.length ? items.map(skillCard).join("") : `<div class="card muted" style="text-align:center">រកមិនឃើញ Skill ទេ។</div>`;
    box.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => openSkill(el.dataset.open, "blueprint")));
  }

  function openSkill(id, tab = "blueprint") {
    const s = E.loadSkills().find((x) => x.id === id);
    if (!s) return;
    state.activeSkill = s;
    state.activeTab = tab;
    state.lastPack = null;
    const m = s.metrics || {};
    const vStyle = E.getVideoStyle(s.visual_type || E.detectVisualType(`${s.title} ${s.category}`, s.platform));
    const srcText = s.visual_type_source === "manual"
      ? "ជ្រើសរើសដោយអ្នក"
      : s.visual_type_source === "gemini_ai"
      ? "វិភាគដោយ Gemini AI"
      : s.visual_type_source === "preset"
      ? "Preset គំរូ"
      : "វិភាគស្វ័យប្រវត្តិ";
    $("#detail-head").innerHTML = `
      <img src="${esc(s.thumbnail || "assets/thumb_explainer.jpg")}" alt="" />
      <div class="skill-meta" style="margin:0 0 0.3rem">
        <span class="tag">${esc(s.platform)}</span>
        <span class="tag">${esc(s.category || "Video Skill")}</span>
      </div>
      <h2>${esc(state.lang === "en" && s.title_en ? s.title_en : s.title)}</h2>
      <div class="style-callout">
        <span class="style-callout-icon">${esc(vStyle.icon)}</span>
        <div>
          <div class="style-callout-label">ប្រភេទវីដេអូ (Detected Video Style) · ${esc(srcText)}</div>
          <div class="style-callout-val">${esc(vStyle.label_km)}</div>
        </div>
      </div>
      <p class="muted" style="margin-top:0.25rem">${esc(state.lang === "en" && s.summary_en ? s.summary_en : s.summary)}</p>
      <div class="metrics-grid">
        <div class="metric"><span>Ratio</span><b>${esc(m.aspect_ratio || "9:16")}</b></div>
        <div class="metric"><span>Length</span><b>${E.formatMMSS(m.duration_sec || 35)}</b></div>
        <div class="metric"><span>Cut</span><b>${esc(m.avg_cut_sec || 2.5)}s</b></div>
        <div class="metric"><span>FPS</span><b>${esc(m.fps || 30)}</b></div>
      </div>`;
    setSubtab(tab);
    go("detail");
  }

  function setSubtab(tab) {
    state.activeTab = tab;
    $$(".subtab").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
    const s = state.activeSkill;
    if (!s) return;
    const bp = s.blueprint || {};
    const pr = s.prompts || {};
    const body = $("#detail-body");

    if (tab === "blueprint") {
      const frames = (s.frames || []).length
        ? `<div class="card"><h3>Extracted Keyframes</h3><div class="filmstrip">${s.frames.map((f) => `<img src="${esc(f)}" alt="" />`).join("")}</div></div>`
        : "";
      const swatches = ((bp.visual_style || {}).palette || []).map((h) => `<span class="swatch" data-cp="${esc(h)}"><i style="background:${esc(h)}"></i>${esc(h)}</span>`).join("");
      body.innerHTML = `<div class="stack">
        ${frames}
        <div class="card">
          <h3>Hook Formula</h3>
          <div class="hook-box">${esc(bp.hook_formula || "")}</div>
          <ul class="list">${(bp.hook_examples || []).map((h) => `<li>${esc(h)}</li>`).join("")}</ul>
        </div>
        <div class="card">
          <h3>រចនាសម្ព័ន្ធតាមវិនាទី</h3>
          ${(bp.structure || []).map((b) => `<div class="beat-card">
            <div class="beat-top"><strong>${esc(b.stage)}</strong><span class="beat-time">${esc(b.time)}</span></div>
            <div class="muted">${esc(b.goal)}</div>
            <div style="font-size:0.78rem;margin-top:0.25rem"><b>Cam:</b> ${esc(b.camera)} · <b>SFX:</b> ${esc(b.sfx)}</div>
          </div>`).join("")}
        </div>
        <div class="card">
          <h3>Visual Palette & Editing</h3>
          <div class="swatches" style="margin-bottom:0.6rem">${swatches}</div>
          <ul class="list">${(bp.editing_recipe || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        </div>
      </div>`;
      body.querySelectorAll("[data-cp]").forEach((el) => el.addEventListener("click", () => copyOrShare(el.dataset.cp)));
    } else if (tab === "prompts") {
      const m = state.promptModel;
      body.innerHTML = `<div class="stack">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center"><h3>Master Style Prompt</h3><button type="button" class="btn-secondary sm" data-cp="${esc(pr.master_style || "")}">Copy</button></div>
          <div class="prompt-box">${esc(pr.master_style || "")}</div>
        </div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem">
            <h3>Scene Prompts</h3>
            <div class="row-actions">
              <button type="button" class="pill ${m === "veo" ? "active" : ""}" data-pm="veo">Veo</button>
              <button type="button" class="pill ${m === "kling" ? "active" : ""}" data-pm="kling">Kling</button>
              <button type="button" class="pill ${m === "runway" ? "active" : ""}" data-pm="runway">Runway</button>
            </div>
          </div>
          ${(pr.scene_prompts || []).map((sp) => `<div class="beat-card">
            <div class="beat-top"><strong>${esc(sp.scene)} (${esc(sp.duration)})</strong><button type="button" class="link-btn" data-cp="${esc(sp[m] || sp.veo || "")}">Copy</button></div>
            <div class="prompt-box">${esc(sp[m] || sp.veo || "")}</div>
          </div>`).join("")}
        </div>
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center"><h3>CapCut Preset</h3><button type="button" class="btn-secondary sm" data-cp="${esc(pr.capcut_preset || "")}">Copy</button></div>
          <div class="prompt-box">${esc(pr.capcut_preset || "")}</div>
        </div>
      </div>`;
      body.querySelectorAll("[data-pm]").forEach((b) => b.addEventListener("click", () => { state.promptModel = b.dataset.pm; setSubtab("prompts"); }));
      body.querySelectorAll("[data-cp]").forEach((b) => b.addEventListener("click", () => copyOrShare(b.dataset.cp)));
    } else if (tab === "skillmd") {
      const md = E.generateSkillMd(s);
      body.innerHTML = `<div class="card">
        <div class="row-actions" style="margin-bottom:0.65rem">
          <button type="button" class="btn-primary sm" id="md-share">Share SKILL.md</button>
          <button type="button" class="btn-secondary sm" id="md-copy">Copy</button>
        </div>
        <pre class="code-box">${esc(md)}</pre>
      </div>`;
      $("#md-share").addEventListener("click", () => copyOrShare(md, `${s.slug}-SKILL.md`, true));
      $("#md-copy").addEventListener("click", () => copyOrShare(md));
    } else if (tab === "generate") {
      const currentStyle = s.visual_type || E.detectVisualType(`${s.title} ${s.category}`, s.platform);
      body.innerHTML = `<div class="card">
        <h3>បង្កើតវីដេអូថ្មីពី Skill នេះ</h3>
        <form id="form-gen">
          <div class="field">
            <label for="g-topic">ប្រធានបទ / ផលិតផលថ្មី *</label>
            <input id="g-topic" class="input" placeholder="ឧ. កាហ្វេទឹកដោះគោទឹកកក ឬ ដំណើរផ្សងព្រេងតុក្កតា 3D" required />
          </div>
          <div class="field">
            <label for="g-style">ប្រភេទវីដេអូដែលត្រូវបង្កើត (3D / គំនូរ / ស្ទីល)</label>
            <select id="g-style" class="input">${styleOptionsHtml(currentStyle)}</select>
          </div>
          <div class="field">
            <label for="g-plat">Platform</label>
            <select id="g-plat" class="input">
              <option value="tiktok" ${s.platform === "tiktok" ? "selected" : ""}>TikTok (9:16)</option>
              <option value="facebook" ${s.platform === "facebook" ? "selected" : ""}>Facebook Reels</option>
              <option value="youtube" ${s.platform === "youtube" ? "selected" : ""}>YouTube</option>
            </select>
          </div>
          <div class="field">
            <label for="g-dur">រយៈពេល (វិនាទី)</label>
            <input id="g-dur" type="number" class="input" value="${esc(s.metrics?.duration_sec || 35)}" min="10" max="900" />
          </div>
          <div class="field">
            <label for="g-lang">ភាសា Script</label>
            <select id="g-lang" class="input">
              <option value="bilingual">ខ្មែរ + English Prompts</option>
              <option value="en">English</option>
            </select>
          </div>
          <div class="field">
            <label for="g-cta">CTA (ស្រេចចិត្ត)</label>
            <input id="g-cta" class="input" placeholder="ឧ. ឆាតសួរតម្លៃ ឬ ចុចកន្ត្រក" />
          </div>
          <button type="submit" class="btn-primary full" id="g-btn">បង្កើត Script & Prompts</button>
        </form>
      </div>
      <div id="gen-out" style="margin-top:0.85rem">${state.lastPack ? packMarkup(state.lastPack) : ""}</div>`;
      bindPackCopy($("#gen-out"));
      $("#form-gen").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("#g-btn");
        btn.disabled = true;
        btn.textContent = "កំពុងបង្កើត...";
        try {
          const pack = await E.generateVideoPack(s, {
            topic: $("#g-topic").value.trim(),
            visual_type: $("#g-style").value,
            platform: $("#g-plat").value,
            duration_sec: Number($("#g-dur").value) || 35,
            language: $("#g-lang").value,
            cta: $("#g-cta").value.trim(),
          }, state.apiKey, state.model);
          state.lastPack = pack;
          $("#gen-out").innerHTML = packMarkup(pack);
          bindPackCopy($("#gen-out"));
          toast(`✓ បង្កើតឈុតវីដេអូ ${pack.visual_type_label || ""} រួចរាល់!`);
        } finally {
          btn.disabled = false;
          btn.textContent = "បង្កើត Script & Prompts";
        }
      });
    } else if (tab === "edit") {
      const currentStyle = s.visual_type || E.detectVisualType(`${s.title} ${s.category}`, s.platform);
      body.innerHTML = `<form id="form-edit" class="card">
        <div class="field"><label>ប្រភេទវីដេអូ (3D / គំនូរ / ស្ទីល)</label><select id="e-style" class="input">${styleOptionsHtml(currentStyle)}</select></div>
        <div class="field"><label>ចំណងជើងខ្មែរ</label><input id="e-title" class="input" value="${esc(s.title)}" required /></div>
        <div class="field"><label>English Title</label><input id="e-en" class="input" value="${esc(s.title_en || "")}" /></div>
        <div class="field"><label>Summary</label><textarea id="e-sum" class="textarea" rows="2">${esc(s.summary || "")}</textarea></div>
        <div class="field"><label>Hook Formula</label><textarea id="e-hook" class="textarea" rows="2">${esc(bp.hook_formula || "")}</textarea></div>
        <div class="row-actions">
          <button type="submit" class="btn-primary">រក្សាទុក</button>
          <button type="button" class="btn-ghost" id="e-del" style="color:#B91C1C">លុប Skill</button>
        </div>
      </form>`;
      $("#form-edit").addEventListener("submit", (e) => {
        e.preventDefault();
        const list = E.loadSkills();
        const target = list.find((x) => x.id === s.id);
        if (target) {
          target.visual_type = $("#e-style").value;
          target.visual_type_source = "manual";
          target.title = $("#e-title").value.trim();
          target.title_en = $("#e-en").value.trim();
          target.summary = $("#e-sum").value.trim();
          target.blueprint.hook_formula = $("#e-hook").value.trim();
          E.saveSkills(list);
          renderHome();
          openSkill(s.id, "blueprint");
          toast("✓ បានរក្សាទុក!");
        }
      });
      $("#e-del").addEventListener("click", () => {
        if (!confirm("លុប Skill នេះមែនទេ?")) return;
        E.saveSkills(E.loadSkills().filter((x) => x.id !== s.id));
        renderHome();
        go("library");
        toast("បានលុប Skill");
      });
    }
  }

  function packMarkup(p) {
    const shareText = `${p.title}\nStyle: ${p.visual_type_label || p.visual_type || ""}\n\nHOOKS:\n${(p.hooks || []).map((h, i) => `${i + 1}. ${h}`).join("\n")}\n\nSCENES:\n${(p.scenes || []).map((sc) => `[${sc.time}] ${sc.stage}\nVO: ${sc.voiceover}\nPrompt: ${sc.prompts?.veo || ""}`).join("\n\n")}\n\nCAPTION:\n${p.caption}`;
    const srtContent = E.generateSrt(p);
    const fullVoText = (p.scenes || []).map((sc) => sc.voiceover).filter(Boolean).join(" ");
    const safeSlug = String(p.topic || "videoskill").toLowerCase().replace(/[^a-z0-9\u1780-\u17ff]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "video";

    return `<div class="stack">
      <div class="card" style="background:var(--dark);color:#FFF">
        ${p.visual_type_label ? `<div style="display:inline-block;padding:0.18rem 0.55rem;border-radius:999px;background:rgba(255,255,255,0.14);font-size:0.72rem;font-weight:700;margin-bottom:0.4rem;">${esc(p.visual_type_label)}</div>` : ""}
        <h3>${esc(p.title)}</h3>
        <div style="font-size:0.75rem;color:#A1A1AA;margin-bottom:0.65rem">${esc(p.aspect_ratio)} · ${E.formatMMSS(p.duration_sec)} · ${esc(p.generation_mode)}</div>
        <div class="row-actions">
          <button type="button" class="btn-primary sm" data-save-srt="${esc(srtContent)}" data-srt-name="${esc(safeSlug)}.srt">Export .SRT (CapCut)</button>
          <button type="button" class="btn-secondary sm" data-share-srt="${esc(srtContent)}" data-srt-name="${esc(safeSlug)}.srt">Share .SRT</button>
          <button type="button" class="btn-secondary sm" data-share="${esc(shareText)}">Share Script</button>
          <button type="button" class="btn-secondary sm" data-cp="${esc(shareText)}">Copy All</button>
        </div>
        <div class="row-actions" style="margin-top:0.55rem;flex-wrap:nowrap;">
          <button type="button" class="btn-secondary sm" data-tts-full="${esc(fullVoText)}" style="flex:1">🔊 ស្ដាប់ Voice</button>
          <button type="button" class="btn-secondary sm" data-ai-tts="${esc(fullVoText)}" style="flex:1">🎙️ AI Voice (.wav)</button>
          <button type="button" class="btn-ghost sm" data-tts-stop style="color:#E4E4E7;flex:0 0 auto;padding:0.42rem 0.55rem">⏹</button>
        </div>
        <div class="tts-audio-slot hidden" style="margin-top:0.6rem"></div>
      </div>
      <div class="card">
        <h3>3 Hook Variations</h3>
        <ul class="list">${(p.hooks || []).map((h) => `<li><strong>${esc(h)}</strong></li>`).join("")}</ul>
      </div>
      <div class="card">
        <h3>Storyboard, Voiceover & AI Video Prompts</h3>
        ${(p.scenes || []).map((sc) => `<div class="beat-card">
          <div class="beat-top">
            <strong>${esc(sc.scene_no)}. ${esc(sc.stage)}</strong>
            <span class="beat-time">${esc(sc.time)}</span>
          </div>
          <div class="vo-box">${esc(sc.voiceover)}</div>
          <div class="row-actions" style="margin:0.35rem 0">
            <button type="button" class="link-btn" data-tts-full="${esc(sc.voiceover || "")}">🔊 អាន</button>
            <button type="button" class="link-btn" data-launch-tool="https://labs.google/fx/tools/flow" data-launch-prompt="${esc(sc.prompts?.veo || "")}">Veo / Flow ↗</button>
            <button type="button" class="link-btn" data-launch-tool="https://klingai.com/" data-launch-prompt="${esc(sc.prompts?.kling || sc.prompts?.veo || "")}">Kling ↗</button>
            <button type="button" class="link-btn" data-launch-tool="https://runwayml.com/" data-launch-prompt="${esc(sc.prompts?.runway || sc.prompts?.veo || "")}">Runway ↗</button>
          </div>
          <div class="muted"><b>Text:</b> ${esc(sc.text_overlay)} · <b>SFX:</b> ${esc(sc.sfx)}</div>
          <div class="prompt-box">${esc(sc.prompts?.veo || "")}</div>
        </div>`).join("")}
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center"><h3>Caption & Hashtags</h3><button type="button" class="btn-secondary sm" data-cp="${esc(p.caption)}">Copy</button></div>
        <div class="prompt-box" style="font-family:var(--sans)">${esc(p.caption)}</div>
      </div>
    </div>`;
  }

  function bindPackCopy(root) {
    if (!root) return;
    root.querySelectorAll("[data-cp]").forEach((b) => b.addEventListener("click", () => copyOrShare(b.dataset.cp)));
    root.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", () => copyOrShare(b.dataset.share, "video-script.txt", true)));

    root.querySelectorAll("[data-save-srt]").forEach((b) => b.addEventListener("click", () => {
      const srt = b.dataset.saveSrt || "";
      const name = b.dataset.srtName || "captions.srt";
      if (window.AndroidBridge?.saveFileToDownloads) {
        try {
          const res = JSON.parse(window.AndroidBridge.saveFileToDownloads(srt, name, "application/x-subrip"));
          if (res.ok) { toast(`✓ រក្សាទុក ${res.path} (Import ចូល CapCut បាន!)`); return; }
        } catch { /* fallback */ }
      }
      const blob = new Blob([srt], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast(`✓ ទាញយក ${name} រួចរាល់!`);
    }));

    root.querySelectorAll("[data-share-srt]").forEach((b) => b.addEventListener("click", () => {
      copyOrShare(b.dataset.shareSrt || "", b.dataset.srtName || "captions.srt", true);
    }));

    root.querySelectorAll("[data-tts-full]").forEach((b) => b.addEventListener("click", () => {
      const text = (b.dataset.ttsFull || "").trim();
      if (!text) return;
      const lang = /[\u1780-\u17FF]/.test(text) ? "km" : "en";
      if (window.AndroidBridge?.speakText && window.AndroidBridge.speakText(text, lang)) {
        toast("🔊 កំពុងអាន Voiceover...");
        return;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "km" ? "km-KH" : "en-US";
        window.speechSynthesis.speak(u);
        toast("🔊 កំពុងអាន Voiceover...");
      } else {
        toast("ទូរសព្ទមិនគាំទ្រសម្លេងអាន TTS ទេ");
      }
    }));

    root.querySelectorAll("[data-tts-stop]").forEach((b) => b.addEventListener("click", () => {
      window.AndroidBridge?.stopSpeaking?.();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      toast("⏹ បានបញ្ឈប់សម្លេង");
    }));

    root.querySelectorAll("[data-ai-tts]").forEach((b) => b.addEventListener("click", async () => {
      if (!state.apiKey) {
        toast("សូមដាក់ Gemini API Key ក្នុង Tab កំណត់ សិន!");
        go("settings");
        return;
      }
      const orig = b.textContent;
      b.disabled = true;
      b.textContent = "⏳ កំពុងបង្កើតសម្លេង AI...";
      try {
        const wavUrl = await E.generateGeminiTtsWav(b.dataset.aiTts || "", state.apiKey, state.voice);
        const slot = b.closest(".card")?.querySelector(".tts-audio-slot");
        if (slot) {
          slot.classList.remove("hidden");
          slot.innerHTML = `<audio controls autoplay src="${wavUrl}" style="width:100%;height:38px;"></audio>`;
        }
        toast("✓ បង្កើតសម្លេង AI រួចរាល់!");
      } catch (err) {
        toast(`TTS error: ${err.message}`);
      } finally {
        b.disabled = false;
        b.textContent = orig;
      }
    }));

    root.querySelectorAll("[data-launch-tool]").forEach((b) => b.addEventListener("click", async () => {
      const prompt = b.dataset.launchPrompt || "";
      const url = b.dataset.launchTool || "";
      await copyOrShare(prompt);
      toast("✓ បាន Copy Prompt! កំពុងបើកកម្មវិធី AI Video...");
      setTimeout(() => {
        if (window.AndroidBridge?.openExternalUrl) window.AndroidBridge.openExternalUrl(url);
        else window.open(url, "_blank");
      }, 450);
    }));
  }

  function renderPacks() {
    state.packs = E.loadPacks();
    const box = $("#packs-container");
    if (!state.packs.length) {
      box.innerHTML = `<div class="card muted" style="text-align:center">មិនទាន់មានគម្រោងនៅឡើយទេ។ សូមបើក Skill ណាមួយ ហើយចុច «បង្កើតវីដេអូ»។</div>`;
      return;
    }
    box.innerHTML = state.packs.map((p) => `<div class="card">
      <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:flex-start">
        <div>
          <h3>${esc(p.title)}</h3>
          <div class="muted">${esc(p.skill_title)} · ${esc(p.aspect_ratio)} · ${E.formatMMSS(p.duration_sec)}</div>
        </div>
        <button type="button" class="btn-ghost sm" data-pdel="${esc(p.id)}" style="color:#B91C1C">លុប</button>
      </div>
      <div class="row-actions" style="margin-top:0.55rem">
        <button type="button" class="btn-secondary sm" data-ptog="${esc(p.id)}">មើល Script</button>
      </div>
      <div class="hidden" id="pbody-${esc(p.id)}" style="margin-top:0.75rem">${packMarkup(p)}</div>
    </div>`).join("");
    box.querySelectorAll("[data-ptog]").forEach((b) => b.addEventListener("click", () => {
      const target = $(`#pbody-${b.dataset.ptog}`);
      target.classList.toggle("hidden");
      bindPackCopy(target);
    }));
    box.querySelectorAll("[data-pdel]").forEach((b) => b.addEventListener("click", () => {
      E.savePacks(E.loadPacks().filter((x) => x.id !== b.dataset.pdel));
      renderPacks();
      toast("បានលុបគម្រោង");
    }));
  }

  /* ==================== VIDEO FILE FRAME EXTRACTOR ==================== */
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  }

  async function inspectVideo(file) {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.src = url;

    try {
      await new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error("timeout")), 6000);
        video.onloadedmetadata = () => { clearTimeout(t); res(); };
        video.onerror = () => { clearTimeout(t); rej(new Error("decode")); };
        video.load();
      });
      const dur = Number(video.duration) || 0;
      const w = video.videoWidth || 0;
      const h = video.videoHeight || 0;
      const frames = [];
      const colors = new Map();
      if (dur > 0 && isFinite(dur)) {
        const c = document.createElement("canvas");
        const ctx = c.getContext("2d", { willReadFrequently: true });
        c.width = 320;
        c.height = w && h ? Math.max(160, Math.round((h / w) * 320)) : 200;
        for (const r of [0.08, 0.25, 0.45, 0.65, 0.85, 0.94]) {
          const ok = await new Promise((res) => {
            const tm = setTimeout(() => res(false), 2200);
            const onS = () => { clearTimeout(tm); video.removeEventListener("seeked", onS); res(true); };
            video.addEventListener("seeked", onS);
            try { video.currentTime = Math.max(0.05, Math.min(dur - 0.1, dur * r)); } catch { clearTimeout(tm); res(false); }
          });
          if (!ok) continue;
          try {
            ctx.drawImage(video, 0, 0, c.width, c.height);
            frames.push(c.toDataURL("image/jpeg", 0.68));
            const d = ctx.getImageData(0, 0, c.width, c.height).data;
            for (let i = 0; i < d.length; i += 4 * 24) {
              const rr = Math.round(d[i] / 32) * 32;
              const gg = Math.round(d[i + 1] / 32) * 32;
              const bb = Math.round(d[i + 2] / 32) * 32;
              const k = `${rr},${gg},${bb}`;
              colors.set(k, (colors.get(k) || 0) + 1);
            }
          } catch { /* skip */ }
        }
      }
      const palette = [];
      for (const [k] of Array.from(colors.entries()).sort((a, b) => b[1] - a[1])) {
        const [r, g, b] = k.split(",").map(Number);
        if (!palette.some((p) => Math.hypot(r - p[0], g - p[1], b - p[2]) < 55)) palette.push([r, g, b]);
        if (palette.length >= 5) break;
      }
      if (w && h) $("#in-file-plat").value = w / h < 0.85 ? "tiktok" : w / h > 1.35 ? "youtube" : "facebook";
      return {
        filename: file.name,
        duration_sec: Math.round(dur),
        width: w || null,
        height: h || null,
        frames,
        palette: palette.map(([r, g, b]) => rgbToHex(r, g, b)),
      };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Receive shared links/text from Android Share Sheet (TikTok / YouTube / Facebook)
  window.onSharedLink = (sharedText) => {
    const match = String(sharedText || "").match(/https?:\/\/\S+/);
    const url = match ? match[0] : String(sharedText || "").trim();
    go("extract");
    $("#src-url").click();
    if (url.startsWith("http")) {
      $("#in-url").value = url;
      const plat = E.detectPlatform(url);
      $("#url-plat").textContent = plat;
      $("#url-plat").classList.remove("hidden");
      toast(`✓ ទទួលបានលីង ${plat.toUpperCase()}!`);
    } else if (url) {
      $("#in-url-notes").value = url;
    }
  };

  // Receive shared video files directly from Gallery / Telegram / Files (ACTION_SEND video/*)
  window.onSharedVideo = (jsonStr) => {
    try {
      const info = typeof jsonStr === "string" ? JSON.parse(jsonStr) : jsonStr;
      if (!info || !info.filename) return;
      state.uploadData = {
        filename: info.filename,
        duration_sec: Number(info.duration_sec) || 0,
        width: info.width || null,
        height: info.height || null,
        frames: Array.isArray(info.frames) ? info.frames : [],
        palette: Array.isArray(info.palette) ? info.palette : [],
      };
      if (info.width && info.height) {
        const r = info.width / info.height;
        $("#in-file-plat").value = r < 0.85 ? "tiktok" : r > 1.35 ? "youtube" : "facebook";
      }
      go("extract");
      $("#src-file").click();
      $("#dz-idle").classList.add("hidden");
      $("#dz-loading").classList.add("hidden");
      $("#dz-preview").classList.remove("hidden");
      $("#pv-name").textContent = info.filename;
      $("#pv-specs").textContent = `${info.width || "?"}×${info.height || "?"} · ${E.formatMMSS(info.duration_sec || 0)} · ${state.uploadData.frames.length} frames`;
      $("#pv-frames").innerHTML = state.uploadData.frames.map((f) => `<img src="${f}" alt="" />`).join("");
      $("#pv-palette").innerHTML = state.uploadData.palette.map((h) => `<span class="swatch"><i style="background:${h}"></i>${h}</span>`).join("");
      $("#in-file-title").value = info.filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      toast(`✓ ទទួលបានវីដេអូ «${info.filename}»!`);
    } catch {
      toast("មិនអាចអានវីដេអូដែលបាន Share បានទេ");
    }
  };

  function init() {
    updateModePill();
    renderHome();

    $$(".bnav-btn").forEach((b) => b.addEventListener("click", () => go(b.dataset.view)));
    $("#btn-go-lib").addEventListener("click", () => go("library"));
    $("#btn-back").addEventListener("click", () => go("library"));
    $("#btn-use-quick").addEventListener("click", () => setSubtab("generate"));
    $("#btn-share-md").addEventListener("click", () => {
      if (state.activeSkill) copyOrShare(E.generateSkillMd(state.activeSkill), `${state.activeSkill.slug}-SKILL.md`, true);
    });
    $("#btn-lang").addEventListener("click", () => {
      state.lang = state.lang === "km" ? "en" : "km";
      localStorage.setItem("vs_lang", state.lang);
      renderHome();
      if (state.activeSkill) openSkill(state.activeSkill.id, state.activeTab);
      toast(state.lang === "km" ? "ភាសាខ្មែរ" : "English");
    });

    $$(".seg-btn").forEach((b) => b.addEventListener("click", () => {
      $$(".seg-btn").forEach((x) => x.classList.toggle("active", x === b));
      $("#form-url").classList.toggle("active", b.dataset.src === "url");
      $("#form-file").classList.toggle("active", b.dataset.src === "file");
    }));

    $("#in-url").addEventListener("input", (e) => {
      const v = e.target.value.trim();
      const chip = $("#url-plat");
      if (!v.startsWith("http")) { chip.classList.add("hidden"); return; }
      chip.textContent = E.detectPlatform(v);
      chip.classList.remove("hidden");
    });

    $("#form-url").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = $("#btn-run-url");
      btn.disabled = true;
      btn.textContent = "កំពុងបំបែក...";
      try {
        const skill = await E.extractSkill({
          source_type: "url",
          url: $("#in-url").value.trim(),
          title_hint: $("#in-url-title").value.trim(),
          visual_type: $("#in-url-style")?.value || "auto",
          notes: $("#in-url-notes").value.trim(),
        }, state.apiKey, state.model);
        const vs = E.getVideoStyle(skill.visual_type);
        $("#in-url").value = "";
        $("#in-url-title").value = "";
        $("#in-url-notes").value = "";
        if ($("#in-url-style")) $("#in-url-style").value = "auto";
        $("#url-plat").classList.add("hidden");
        renderHome();
        openSkill(skill.id, "blueprint");
        toast(`✓ បំបែកជា Skill (${vs.icon} ${vs.label_km})!`);
      } finally {
        btn.disabled = false;
        btn.textContent = "បំបែកជា Skill ឥឡូវ →";
      }
    });

    $("#in-file").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      $("#dz-idle").classList.add("hidden");
      $("#dz-preview").classList.add("hidden");
      $("#dz-loading").classList.remove("hidden");
      $("#dz-loading-text").textContent = `កំពុងអាន «${file.name}»...`;
      try {
        const info = await inspectVideo(file);
        state.uploadData = info;
        $("#pv-name").textContent = file.name;
        $("#pv-specs").textContent = `${info.width || "?"}×${info.height || "?"} · ${E.formatMMSS(info.duration_sec)} · ${info.frames.length} frames`;
        $("#pv-frames").innerHTML = info.frames.map((f) => `<img src="${f}" alt="" />`).join("");
        $("#pv-palette").innerHTML = info.palette.map((h) => `<span class="swatch"><i style="background:${h}"></i>${h}</span>`).join("");
      } catch {
        state.uploadData = { filename: file.name, duration_sec: 0, width: null, height: null, frames: [], palette: [] };
        $("#pv-name").textContent = file.name;
        $("#pv-specs").textContent = `${Math.max(1, Math.round(file.size / 1024))} KB · រួចរាល់`;
        $("#pv-frames").innerHTML = "";
        $("#pv-palette").innerHTML = "";
      }
      if (!$("#in-file-title").value.trim()) $("#in-file-title").value = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
      $("#dz-loading").classList.add("hidden");
      $("#dz-preview").classList.remove("hidden");
      toast("✓ បានជ្រើសរើសវីដេអូ!");
    });

    $("#form-file").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.uploadData) return toast("សូមជ្រើសរើសវីដេអូសិន!");
      const btn = $("#btn-run-file");
      btn.disabled = true;
      btn.textContent = "កំពុងបំបែក...";
      try {
        const skill = await E.extractSkill({
          source_type: "upload",
          platform: $("#in-file-plat").value,
          visual_type: $("#in-file-style")?.value || "auto",
          title_hint: $("#in-file-title").value.trim(),
          notes: $("#in-file-notes").value.trim(),
          ...state.uploadData,
        }, state.apiKey, state.model);
        const vs = E.getVideoStyle(skill.visual_type);
        renderHome();
        openSkill(skill.id, "blueprint");
        toast(`✓ ប្រភេទវីដេអូ៖ ${vs.icon} ${vs.label_km}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "បំបែកជា Skill ឥឡូវ →";
      }
    });

    $("#lib-search").addEventListener("input", (e) => { state.search = e.target.value; renderLibrary(); });
    $("#lib-filters").addEventListener("click", (e) => {
      const p = e.target.closest(".pill");
      if (!p) return;
      $$("#lib-filters .pill").forEach((x) => x.classList.toggle("active", x === p));
      state.filterPlat = p.dataset.plat;
      renderLibrary();
    });
    $$(".subtab").forEach((b) => b.addEventListener("click", () => setSubtab(b.dataset.tab)));

    $("#btn-get-gemini-key")?.addEventListener("click", () => {
      const url = "https://aistudio.google.com/apikey";
      if (window.AndroidBridge?.openExternalUrl) window.AndroidBridge.openExternalUrl(url);
      else window.open(url, "_blank");
    });
    $("#btn-paste-key")?.addEventListener("click", async () => {
      let clip = "";
      if (window.AndroidBridge?.getClipboardText) {
        clip = window.AndroidBridge.getClipboardText().trim();
      } else if (navigator.clipboard?.readText) {
        try { clip = (await navigator.clipboard.readText()).trim(); } catch { /* ignore */ }
      }
      if (!clip) { toast("Clipboard ទទេ!"); return; }
      $("#set-key").value = clip;
      toast("✓ បាន Paste Key! ចុច «រក្សាទុក»");
    });
    $("#btn-save-key").addEventListener("click", () => {
      state.apiKey = $("#set-key").value.trim();
      state.model = $("#set-model").value;
      state.voice = $("#set-voice")?.value || "Kore";
      localStorage.setItem("vs_gemini_key", state.apiKey);
      localStorage.setItem("vs_gemini_model", state.model);
      localStorage.setItem("vs_tts_voice", state.voice);
      updateModePill();
      toast("✓ បានរក្សាទុក!");
    });
    $("#btn-del-key").addEventListener("click", () => {
      state.apiKey = "";
      localStorage.removeItem("vs_gemini_key");
      $("#set-key").value = "";
      updateModePill();
      toast("បានលុប Key");
    });
    $("#btn-test-key").addEventListener("click", async () => {
      $("#set-msg").textContent = "កំពុងសាកល្បង...";
      const res = await E.testGeminiKey($("#set-key").value.trim());
      $("#set-msg").textContent = res.message;
    });

    function buildBackupJson() {
      return JSON.stringify(
        {
          app: "VideoSkill Studio",
          exported_at: new Date().toISOString(),
          skills: E.loadSkills(),
          packs: E.loadPacks(),
        },
        null,
        2
      );
    }

    $("#btn-backup-export")?.addEventListener("click", () => {
      const json = buildBackupJson();
      const stamp = new Date().toISOString().slice(0, 10);
      const fname = `videoskill-backup-${stamp}.json`;
      if (window.AndroidBridge?.saveFileToDownloads) {
        try {
          const res = JSON.parse(window.AndroidBridge.saveFileToDownloads(json, fname, "application/json"));
          if (res.ok) { toast(`✓ រក្សាទុក ${res.path}`); return; }
        } catch { /* fallback */ }
      }
      const blob = new Blob([json], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = fname;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast(`✓ ទាញយក ${fname} រួចរាល់!`);
    });

    $("#btn-backup-share")?.addEventListener("click", () => {
      copyOrShare(buildBackupJson(), "videoskill-backup.json", true);
    });

    $("#in-restore-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (!Array.isArray(data.skills)) throw new Error("Invalid backup file");
        const existingSkills = E.loadSkills();
        const mergedSkills = [...data.skills];
        for (const s of existingSkills) {
          if (!mergedSkills.some((x) => x.id === s.id)) mergedSkills.push(s);
        }
        E.saveSkills(mergedSkills);
        if (Array.isArray(data.packs)) {
          const existingPacks = E.loadPacks();
          const mergedPacks = [...data.packs];
          for (const p of existingPacks) {
            if (!mergedPacks.some((x) => x.id === p.id)) mergedPacks.push(p);
          }
          E.savePacks(mergedPacks);
        }
        renderHome();
        toast(`✓ Restore ជោគជ័យ (${data.skills.length} Skills)!`);
      } catch (err) {
        toast(`Restore មិនបានសម្រេច: ${err.message}`);
      } finally {
        e.target.value = "";
      }
    });

    // ==================== IN-APP UPDATE SYSTEM ====================
    const DEFAULT_UPDATE_URL = "https://raw.githubusercontent.com/thongchomrern/skill-apk/main/version.json";
    let installedVersion = { version_name: "1.3.0", version_code: 8 };
    let availableUpdate = null;

    function readInstalledVersion() {
      try {
        if (window.AndroidBridge?.getAppVersionJson) {
          const parsed = JSON.parse(window.AndroidBridge.getAppVersionJson());
          if (parsed?.version_name) installedVersion = parsed;
        }
      } catch { /* fallback default */ }
      const label = `v${installedVersion.version_name} (Build ${installedVersion.version_code})`;
      if ($("#upd-current-ver")) $("#upd-current-ver").textContent = label;
    }

    function setUpdateStatus(text, mode = "") {
      const box = $("#upd-status-box");
      if (!box) return;
      box.textContent = text;
      box.className = `update-status-box${mode ? " " + mode : ""}`;
      box.classList.remove("hidden");
    }

    function showUpdateAvailable(info, openModalNow = false) {
      availableUpdate = info;
      const ver = info.version_name || "new";
      $("#update-nav-dot").classList.remove("hidden");
      $("#update-top-dot")?.classList.remove("hidden");
      $("#update-banner-title").textContent = `មានកំណែថ្មី v${ver}!`;
      $("#update-banner-sub").textContent = info.is_demo
        ? "សាកល្បងលោតសញ្ញា Update (Demo)"
        : "ចុចដើម្បីមើលអ្វីដែលថ្មី និង Update";
      $("#update-banner").classList.remove("hidden");

      const badge = $("#upd-status-badge");
      if (badge) {
        badge.textContent = `មាន v${ver}`;
        badge.classList.add("has-update");
      }
      setUpdateStatus(`រកឃើញកំណែថ្មី v${ver} (Build ${info.version_code || "?"})!`, "found");

      if (openModalNow) openUpdateModal();
    }

    function openUpdateModal() {
      if (!availableUpdate) return;
      const u = availableUpdate;
      $("#modal-ver-line").textContent = `v${installedVersion.version_name} → v${u.version_name}`;
      $("#modal-upd-date").textContent = u.released_at
        ? `កាលបរិច្ឆេទ៖ ${u.released_at}${u.apk_size_mb ? ` · ទំហំ ${u.apk_size_mb} MB` : ""}`
        : "";
      const notes = state.lang === "en" && Array.isArray(u.changelog_en) && u.changelog_en.length
        ? u.changelog_en
        : Array.isArray(u.changelog_km) && u.changelog_km.length
        ? u.changelog_km
        : ["កែលម្អល្បឿន និងស្ថិរភាពកម្មវិធី", "បន្ថែមមុខងារថ្មីៗ"];
      $("#modal-changelog-list").innerHTML = notes.map((n) => `<li>${esc(n)}</li>`).join("");
      $("#modal-dl-progress").classList.add("hidden");
      $("#btn-modal-install").disabled = false;
      $("#btn-modal-install").textContent = u.is_demo
        ? "បិទការសាកល្បង (Demo)"
        : "ទាញយក & ដំឡើងឥឡូវ";
      $("#update-modal").classList.remove("hidden");
    }

    function closeUpdateModal() {
      $("#update-modal").classList.add("hidden");
    }

    function resolveUpdateApkUrl(rawApkUrl, manifestUrl) {
      const apk = String(rawApkUrl || "").trim();
      if (/^https?:\/\//i.test(apk)) return apk;
      if (apk.startsWith("/") && /^https?:\/\//i.test(manifestUrl)) {
        try {
          const u = new URL(manifestUrl);
          return `${u.origin}${apk}`;
        } catch { /* fall through */ }
      }
      return apk;
    }

    async function checkForUpdates(manual = false) {
      const savedUrl = (localStorage.getItem("vs_update_url") || "").trim();
      const inputEl = $("#upd-url");
      const targetUrl = (manual && inputEl?.value.trim()) || savedUrl || DEFAULT_UPDATE_URL;

      if (manual) {
        localStorage.setItem("vs_update_url", targetUrl);
        $("#btn-check-update").disabled = true;
        setUpdateStatus("កំពុងពិនិត្យកំណែថ្មី...");
      }

      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 9000);
        const sep = targetUrl.includes("?") ? "&" : "?";
        const fetchUrl = `${targetUrl}${sep}t=${Date.now()}`;
        const res = await fetch(fetchUrl, { cache: "no-store", signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const remoteCode = Number(data.version_code) || 0;
        const localCode = Number(installedVersion.version_code) || 0;

        if (remoteCode > localCode) {
          data.apk_url = resolveUpdateApkUrl(data.apk_url, targetUrl);
          showUpdateAvailable(data, manual);
          if (!manual) toast(`🔔 មាន Update ថ្មី v${data.version_name}!`);
        } else {
          availableUpdate = null;
          $("#update-nav-dot").classList.add("hidden");
          $("#update-top-dot")?.classList.add("hidden");
          $("#update-banner").classList.add("hidden");
          const badge = $("#upd-status-badge");
          if (badge) {
            badge.textContent = "ចុងក្រោយ";
            badge.classList.remove("has-update");
          }
          if (manual) {
            setUpdateStatus(`✓ អ្នកកំពុងប្រើកំណែចុងក្រោយបំផុត (v${installedVersion.version_name}) ហើយ!`, "ok");
            toast("✓ កំណែចុងក្រោយហើយ!");
          }
        }
      } catch (err) {
        if (manual) {
          setUpdateStatus(`មិនអាចភ្ជាប់ពិនិត្យ Update បានទេ (${err.message || "Network error"})។ សូមពិនិត្យ Wi-Fi ឬ Link។`);
        }
      } finally {
        if (manual && $("#btn-check-update")) $("#btn-check-update").disabled = false;
      }
    }

    // Native Android callback when DownloadManager progresses/finishes
    window.onUpdateDownloadState = (dlState, message) => {
      const box = $("#modal-dl-progress");
      if (box) {
        box.textContent = message || dlState;
        box.classList.remove("hidden");
      }
      if (dlState === "downloaded") {
        $("#btn-modal-install").disabled = false;
        $("#btn-modal-install").textContent = "ទាញយក & ដំឡើងម្ដងទៀត";
      } else if (dlState === "error") {
        $("#btn-modal-install").disabled = false;
        $("#btn-modal-install").textContent = "សាកល្បងទាញយកម្ដងទៀត";
      }
      toast(message || dlState);
    };

    readInstalledVersion();
    const storedUpdUrl = (localStorage.getItem("vs_update_url") || "").trim() || DEFAULT_UPDATE_URL;
    const storedAutoUpd = localStorage.getItem("vs_update_auto") !== "0";
    if ($("#upd-url")) $("#upd-url").value = storedUpdUrl;
    if ($("#upd-auto")) $("#upd-auto").checked = storedAutoUpd;

    $("#btn-top-update")?.addEventListener("click", () => {
      if (availableUpdate) {
        openUpdateModal();
      } else {
        go("settings");
      }
    });
    $("#btn-banner-open").addEventListener("click", openUpdateModal);
    $("#btn-banner-close").addEventListener("click", () => $("#update-banner").classList.add("hidden"));
    $("#btn-modal-close").addEventListener("click", closeUpdateModal);
    $("#btn-modal-later").addEventListener("click", closeUpdateModal);
    $("#update-modal").addEventListener("click", (e) => {
      if (e.target.id === "update-modal") closeUpdateModal();
    });

    $("#btn-save-upd").addEventListener("click", () => {
      const u = $("#upd-url").value.trim();
      localStorage.setItem("vs_update_url", u);
      setUpdateStatus(u ? "✓ បានរក្សាទុក Update Link ហើយ!" : "បានសម្អាត Update Link។", u ? "ok" : "");
      toast("✓ បានរក្សាទុក Link");
    });

    $("#upd-auto").addEventListener("change", (e) => {
      localStorage.setItem("vs_update_auto", e.target.checked ? "1" : "0");
    });

    $("#btn-check-update").addEventListener("click", () => checkForUpdates(true));

    $("#btn-demo-update").addEventListener("click", () => {
      showUpdateAvailable(
        {
          version_name: `${installedVersion.version_name.split(".").slice(0, 2).join(".")}.${(Number(installedVersion.version_name.split(".")[2]) || 0) + 1}`,
          version_code: (Number(installedVersion.version_code) || 2) + 1,
          released_at: "2026-12-24",
          apk_size_mb: 3.1,
          apk_url: "",
          is_demo: true,
          changelog_km: [
            "ឧទាហរណ៍៖ បន្ថែម Skill គំរូថ្មីៗ និងមុខងារបំបែកវីដេអូកាន់តែលឿន",
            "ឧទាហរណ៍៖ កែលម្អ Prompt សម្រាប់ Veo 3, Kling និង Runway",
            "ពេលអ្នកបន្ថែម Link version.json ពិត ប្រព័ន្ធនឹងលោតសញ្ញាបែបនេះស្វ័យប្រវត្តិ!",
          ],
        },
        true
      );
    });

    $("#btn-modal-install").addEventListener("click", () => {
      if (!availableUpdate) return;
      if (availableUpdate.is_demo) {
        closeUpdateModal();
        toast("✓ នេះជាផ្ទាំងសាកល្បង Update (Demo)");
        return;
      }
      if (!availableUpdate.apk_url) {
        toast("មិនមាន APK URL ទេ");
        return;
      }
      $("#btn-modal-install").disabled = true;
      $("#btn-modal-install").textContent = "កំពុងចាប់ផ្ដើមទាញយក...";
      if (window.AndroidBridge?.downloadAndInstallApk) {
        window.AndroidBridge.downloadAndInstallApk(availableUpdate.apk_url, availableUpdate.version_name);
      } else {
        window.open(availableUpdate.apk_url, "_blank");
        $("#btn-modal-install").disabled = false;
        $("#btn-modal-install").textContent = "ទាញយក & ដំឡើងឥឡូវ";
      }
    });

    $("#btn-modal-browser").addEventListener("click", () => {
      if (!availableUpdate || availableUpdate.is_demo || !availableUpdate.apk_url) {
        toast("មិនមាន Link APK ពិតសម្រាប់បើកទេ");
        return;
      }
      if (window.AndroidBridge?.openExternalUrl) {
        window.AndroidBridge.openExternalUrl(availableUpdate.apk_url);
      } else {
        window.open(availableUpdate.apk_url, "_blank");
      }
    });

    // Notify Android shell if a link or video was shared before JS booted
    if (window.AndroidBridge?.consumePendingSharedText) {
      const pending = window.AndroidBridge.consumePendingSharedText();
      if (pending) window.onSharedLink(pending);
    }
    if (window.AndroidBridge?.consumePendingSharedVideo) {
      const pendingVid = window.AndroidBridge.consumePendingSharedVideo();
      if (pendingVid) window.onSharedVideo(pendingVid);
    }

    // Auto-check updates gently 1.5s after launch if URL configured
    if (storedAutoUpd && storedUpdUrl) {
      setTimeout(() => checkForUpdates(false), 1500);
    }
  }

  init();
})();
