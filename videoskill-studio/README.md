# VideoSkill Studio

កម្មវិធីបំបែកវីដេអូ ឬលីង (**Facebook / YouTube / TikTok**) ទៅជា **Video Creation Skill** ដែលអាចរក្សាទុក និងយកទៅបង្កើតវីដេអូថ្មីៗបានជារៀងរហូត។

A bilingual (Khmer + English) studio app that turns any uploaded video or social video link (Facebook, YouTube, TikTok) into a reusable **Video Creation Skill** — complete with Blueprint, AI Video Prompts (Veo / Kling / Runway), downloadable `SKILL.md` for AI agents, and a built-in Video Generator.

## Features
- **Extract from Link (Facebook / YouTube / TikTok / Instagram)** — Automatic platform detection, `yt-dlp` metadata extraction (when installed) + public oEmbed fallback + notes/transcript context.
- **Extract from Local Video File** — Real in-browser `<video>` + `<canvas>` extraction of keyframes, resolution, duration, aspect ratio, dominant color palette, and visual pacing (no `ffmpeg` required!). Optional `ffprobe`/`ffmpeg` server support also built in.
- **All-in-One Skill Output**:
  - **Blueprint**: Hook formula, timestamped beat structure, visual/color/lighting guide, palette swatches, audio/SFX notes, caption rules, and CapCut editing checklist.
  - **AI Video Prompts**: Master style anchor, thumbnail prompt, and scene-by-scene prompts for **Veo 3**, **Kling**, and **Runway**.
  - **Agent `SKILL.md`**: Valid YAML-frontmatter `SKILL.md` ready for Antigravity, Claude Skills, ChatGPT Custom GPTs, etc. — download as `.md`, `.json`, or full `.zip` bundle.
  - **Use Skill Generator**: Enter any new topic and immediately produce hooks, timestamped Khmer/English script & voiceover, storyboard, AI prompts, CapCut preset, caption & hashtags.
  - **Edit & Save**: Refine any Skill rule and persist locally in `data/skills.json`.
- **Optional Gemini AI Multimodal Mode**: Add your own Gemini API key in Settings (stored only in your browser or via `GEMINI_API_KEY` env var) for deep frame-by-frame AI vision analysis and script generation. Works completely out-of-the-box without an API key too!

## Run Locally
```bash
cd videoskill-studio
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```

For full Facebook/YouTube/TikTok link downloading and server-side frame probing on your own machine, also install `ffmpeg` and `yt-dlp`.
