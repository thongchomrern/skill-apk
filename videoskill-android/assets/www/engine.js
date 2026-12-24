/* ============================================================================
   VideoSkill Studio Mobile — Standalone Offline Skill Engine (JS)
   Runs 100% on-device with zero server required + optional Gemini AI API.
   ============================================================================ */

window.VideoSkillEngine = (() => {
  "use strict";

  const STORAGE_SKILLS = "vs_mobile_skills_v1";
  const STORAGE_PACKS = "vs_mobile_packs_v1";

  function nowIso() {
    return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  }

  function slugify(text) {
    const cleaned = String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return (cleaned || `video-skill-${Math.random().toString(16).slice(2, 8)}`).slice(0, 48);
  }

  function formatMMSS(sec) {
    const total = Math.max(0, Math.round(Number(sec) || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function detectPlatform(url) {
    const lower = String(url || "").toLowerCase();
    if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
    if (lower.includes("tiktok.com") || lower.includes("vm.tiktok")) return "tiktok";
    if (lower.includes("facebook.com") || lower.includes("fb.watch") || lower.includes("fb.com")) return "facebook";
    if (lower.includes("instagram.com")) return "instagram";
    return "other";
  }

  function inferAspectRatio(width, height, platform) {
    const w = Number(width) || 0;
    const h = Number(height) || 0;
    if (w > 0 && h > 0) {
      const r = w / h;
      if (r < 0.72) return "9:16";
      if (r < 0.9) return "4:5";
      if (r <= 1.15) return "1:1";
      if (r >= 1.55) return "16:9";
      return `${w}:${h}`;
    }
    if (platform === "tiktok" || platform === "facebook" || platform === "instagram") return "9:16";
    return "16:9";
  }

  const VIDEO_STYLES = [
    {
      id: "3d_animation",
      icon: "🧊",
      label_km: "3D មានចលនា (Pixar / Blender)",
      label_en: "3D Animation",
      prompt_anchor: "Stylized 3D animated short film, Pixar and Blender Cycles render quality, expressive characters, soft global illumination, tactile subsurface scattering materials, rich depth of field, vibrant polished 3D motion",
      lighting: "Soft three-point 3D studio rim lighting with warm global illumination bounce.",
      color_grade: "Vibrant clean Pixar-inspired color grade with soft pastel shadows.",
      transitions: "Playful whip-zooms, object morph wipes, smooth 3D camera fly-throughs.",
      keywords: /3d|pixar|blender|cgi|unreal|octanerender|character 3d|3d animation|តុក្កតា 3d|គំនូរ 3d/i,
      thumb: "assets/thumb_3d.jpg",
    },
    {
      id: "2d_cartoon",
      icon: "🎨",
      label_km: "គំនូរជីវចល 2D / Anime",
      label_en: "2D Cartoon / Anime",
      prompt_anchor: "Vibrant 2D hand-drawn cartoon animation and modern anime aesthetic, clean crisp line art, expressive cel-shading, dynamic smear frames, richly painted storybook backgrounds",
      lighting: "Stylized cel-shaded rim highlights with dramatic painted sky lighting.",
      color_grade: "Lively saturated 2D illustration palette with crisp ink contrast.",
      transitions: "Speed-line smash cuts, painted brush wipes, zoom-into-eye transitions.",
      keywords: /2d|anime|cartoon|manga|cel.?shad|គំនូរជីវចល|កាតូន|គំនូរមានចលនា|តុក្កតា/i,
      thumb: "assets/thumb_3d.jpg",
    },
    {
      id: "whiteboard_sketch",
      icon: "✏️",
      label_km: "គំនូរដៃ / ចរចរ / Whiteboard",
      label_en: "Whiteboard / Hand-Drawn Sketch",
      prompt_anchor: "Clean hand-drawn whiteboard explainer animation, black marker ink strokes sketching live on warm off-white textured paper, subtle coral and teal highlighter accents, educational doodle storytelling",
      lighting: "Even flat overhead illustration lighting with soft paper texture grain.",
      color_grade: "Minimal warm paper white, crisp charcoal ink, selective coral/teal highlights.",
      transitions: "Hand-erasing wipes, page-flip slides, continuous line-draw camera pans.",
      keywords: /whiteboard|sketch|drawing|hand.?drawn|charcoal|pencil|គំនូរដៃ|គំនូរចរចរ|គូរ|ក្រដាស|សរសេរ/i,
      thumb: "assets/thumb_explainer.jpg",
    },
    {
      id: "stick_doodle",
      icon: "🖍️",
      label_km: "គំនូរមនុស្សដំបង / Doodle",
      label_en: "Stick Figure / Doodle",
      prompt_anchor: "Playful minimalist stick-figure doodle animation, bold clean black marker characters with expressive faces on clean cream background, colorful pop accent arrows and icons, snappy comedic pacing",
      lighting: "Flat clean graphic illumination with crisp high-contrast silhouettes.",
      color_grade: "Clean cream canvas with bold ink black and bright pop highlight colors.",
      transitions: "Quick comic panel slides, pop-in bounce cuts, doodle arrow pans.",
      keywords: /stick.?fig|doodle|comic|មនុស្សដំបង|គំនូរកំប្លែង|គំនូរសាមញ្ញ/i,
      thumb: "assets/thumb_explainer.jpg",
    },
    {
      id: "motion_graphics",
      icon: "✨",
      label_km: "Motion Graphics / Infographic",
      label_en: "Motion Graphics / Infographic",
      prompt_anchor: "Sleek modern flat motion graphics explainer animation, geometric vector icons, smooth kinetic glass cards, crisp data charts animating on beat, polished SaaS explainer aesthetic",
      lighting: "Clean soft graphic studio gradient glow with subtle drop depth.",
      color_grade: "Modern high-contrast editorial infographic palette.",
      transitions: "Smooth ease-out shape morphs, sliding mask reveals, kinetic zoom snaps.",
      keywords: /motion.?graphic|infographic|after.?effects|kinetic|vector|ក្រាហ្វិក|ពន្យល់|chart|diagram/i,
      thumb: "assets/thumb_explainer.jpg",
    },
    {
      id: "claymation",
      icon: "🧱",
      label_km: "តុក្កតាដីឥដ្ឋ / Stop-Motion",
      label_en: "Claymation / Stop-Motion",
      prompt_anchor: "Charming handcrafted claymation stop-motion animation, subtle fingerprints on sculpted polymer clay characters, miniature cardboard and felt diorama sets, tactile macro lens depth of field, cozy warm studio light",
      lighting: "Miniature practical tabletop softboxes casting cozy physical shadows.",
      color_grade: "Warm nostalgic handcrafted matte tones with rich tactile textures.",
      transitions: "Charming 12fps stop-motion snap cuts, miniature set rotations.",
      keywords: /clay|stop.?motion|plasticine|felt|miniature|ដីឥដ្ឋ|តុក្កតាដៃ/i,
      thumb: "assets/thumb_3d.jpg",
    },
    {
      id: "isometric_3d",
      icon: "🎮",
      label_km: "3D ហ្គេម / Isometric / Low-Poly",
      label_en: "Isometric / Low-Poly 3D",
      prompt_anchor: "Clean isometric 3D diorama animation, stylized low-poly game world architecture, floating miniature islands and crisp geometric characters, playful pastel lighting, ultra-clean orthographic camera glide",
      lighting: "Crisp isometric sun key light with gentle ambient occlusion shadows.",
      color_grade: "Vibrant pastel game-engine palette with clean material contrast.",
      transitions: "Smooth orbital isometric camera pans, pop-up tile builds.",
      keywords: /isometric|low.?poly|game|voxel|minecraft|roblox|3d ហ្គេម/i,
      thumb: "assets/thumb_3d.jpg",
    },
    {
      id: "ai_cinema",
      icon: "🎬",
      label_km: "ភាពយន្ត AI ដូចពិត (Realistic AI)",
      label_en: "Cinematic AI Realism",
      prompt_anchor: "Ultra-realistic 35mm cinema AI film, natural skin and environment textures, atmospheric golden-hour or moody volumetric lighting, smooth anamorphic dolly camera moves, organic film grain",
      lighting: "Cinematic directional natural key light with atmospheric rim backlighting.",
      color_grade: "Rich Kodak 35mm film grade with subtle halation and matte shadows.",
      transitions: "Audio-led L-cuts, gentle cross dissolves, poetic match cuts.",
      keywords: /cinematic|ai film|realistic|sora|veo|kling|runway|35mm|ភាពយន្ត|ដូចពិត/i,
      thumb: "assets/thumb_story.jpg",
    },
    {
      id: "live_action",
      icon: "📹",
      label_km: "វីដេអូថតផ្ទាល់ / មនុស្សពិត",
      label_en: "Live-Action / Real Footage",
      prompt_anchor: "Authentic live-action commercial footage shot on handheld camera, real-world natural daylight, genuine human movement and tactile textures, crisp modern social-media realism",
      lighting: "Natural window daylight or clean portable softbox.",
      color_grade: "Clean true-to-life commercial neutral grade with natural skin tones.",
      transitions: "Snappy hard J-cuts, whip pans, punch-in zooms.",
      keywords: /review|unbox|vlog|live|product|coffee|food|shop|ថតផ្ទាល់|មនុស្សពិត|រីវីវ|លក់/i,
      thumb: "assets/thumb_product.jpg",
    },
    {
      id: "talking_head",
      icon: "🎙️",
      label_km: "Talking Head / ពន្យល់មុខកាមេរ៉ា",
      label_en: "Talking Head / Presenter",
      prompt_anchor: "Crisp studio talking-head presenter setup, eye-level 35mm lens, softly blurred modern desk background with warm practical lamp, clean visual B-roll inserts",
      lighting: "45-degree softbox key light with warm background rim lamp.",
      color_grade: "Architectural clean teal-and-amber presenter grade.",
      transitions: "Clean straight cuts with B-roll cutaway overlays and zoom punches.",
      keywords: /talking.?head|podcast|interview|presenter|និយាយ|មុខកាមេរ៉ា|ផតខាស/i,
      thumb: "assets/thumb_explainer.jpg",
    },
  ];

  function getVideoStyle(styleId) {
    return VIDEO_STYLES.find((s) => s.id === styleId) || VIDEO_STYLES.find((s) => s.id === "live_action");
  }

  function detectVisualType(text, platform) {
    const src = String(text || "");
    for (const s of VIDEO_STYLES) {
      if (s.id === "live_action" || s.id === "talking_head") continue;
      if (s.keywords.test(src)) return s.id;
    }
    if (VIDEO_STYLES.find((s) => s.id === "talking_head").keywords.test(src)) return "talking_head";
    if (platform === "youtube") return "talking_head";
    if (platform === "facebook") return "ai_cinema";
    return "live_action";
  }

  function seedSkills() {
    return [
      {
        id: "skill-tiktok-product-fastcut",
        slug: "tiktok-product-fastcut-review",
        title: "TikTok វីដេអូរីវីវផលិតផលកាត់លឿន",
        title_en: "TikTok Fast-Cut Product Review",
        summary: "រូបមន្តវីដេអូខ្លី 30-45 វិនាទី កាត់ប្លង់លឿន 1.5-2.5 វិនាទី/ប្លង់ ផ្ដោតលើបញ្ហា → ដំណោះស្រាយ → ភស្តុតាង → CTA សម្រាប់លក់ផលិតផល ឬ F&B។",
        summary_en: "High-retention 30-45s vertical product review formula with 1.5-2.5s cuts following Problem → Demo Proof → Benefit → Urgency CTA.",
        platform: "tiktok",
        visual_type: "live_action",
        visual_type_source: "preset",
        category: "Product Review / Sales",
        analysis_mode: "template",
        analysis_note: "Curated mobile studio preset.",
        thumbnail: "assets/thumb_product.jpg",
        frames: [],
        metrics: { duration_sec: 35, aspect_ratio: "9:16", resolution: "1080×1920", fps: 30, avg_cut_sec: 2.1, pacing: "Fast / High-Energy", bpm_target: "118–128 BPM", estimated_shots: 16 },
        blueprint: {
          hook_formula: "0–3s: បង្ហាញលទ្ធផល ឬបញ្ហាភ្លាមៗដោយសកម្មភាពជាក់ស្តែង (Pattern Interrupt) + អក្សរធំ 3-5 ពាក្យ។",
          hook_examples: [
            "ឈប់ទិញ [ផលិតផល] បែបចាស់ទៀត! មើលភាពខុសគ្នានេះ...",
            "3 វិនាទីដំបូង ខ្ញុំគិតថាធម្មតា តែដល់សាកផ្ទាល់...",
            "ហេតុអ្វីមនុស្ស 90% ប្រើ [ផលិតផល] ខុសរបៀប?",
          ],
          structure: [
            { time: "0:00 – 0:03", stage: "Hook / ចាប់អារម្មណ៍", goal: "បញ្ឈប់ការ Scroll ដោយប្លង់ Close-up + សំណួរភ្ញាក់ផ្អើល", camera: "Extreme close-up push-in", text_overlay: "កុំទិញមុនមើលវីដេអូនេះ!", sfx: "Whoosh + pop" },
            { time: "0:03 – 0:10", stage: "Pain Point / បញ្ហា", goal: "រំលឹកបញ្ហាប្រចាំថ្ងៃដែលអ្នកមើលធ្លាប់ជួប", camera: "Eye-level medium shot, jump cuts", text_overlay: "បញ្ហាធំបំផុត...", sfx: "Subtle thud" },
            { time: "0:10 – 0:24", stage: "Demo & Proof / បង្ហាញភស្តុតាង", goal: "បង្ហាញការប្រើផ្ទាល់ 3 ចំណុចខ្លីៗជាមួយ Macro shot", camera: "45° tabletop + overhead macro", text_overlay: "✓ ទី១  ✓ ទី២  ✓ ទី៣", sfx: "ASMR sound + riser" },
            { time: "0:24 – 0:31", stage: "Result / លទ្ធផល", goal: "បង្ហាញ Before/After និងប្រយោជន៍ចម្បង", camera: "Smooth slow zoom out", text_overlay: "ចំណេញពេល 2×", sfx: "Bright chime" },
            { time: "0:31 – 0:35", stage: "CTA / អំពាវនាវ", goal: "ណែនាំឲ្យចុច Link/Comment ភ្លាមៗ", camera: "Centered hero packshot", text_overlay: "ចុចកន្ត្រកខាងក្រោម 👇", sfx: "Clean pop" },
          ],
          visual_style: {
            lighting: "Natural warm morning window light (soft side diffusion).",
            color_grade: "Clean commercial warm neutral with rich earthy midtones.",
            palette: ["#F5EFE6", "#C89B7B", "#6B4226", "#1F2937", "#D94826"],
            framing: "Vertical 9:16; keep text inside center 70% safe zone.",
            transitions: "Hard J-cuts on action, whip pan on problem→solution.",
          },
          audio_style: {
            voiceover: "Enthusiastic friend-to-friend tone (150-165 words/min). Trim pauses >0.15s.",
            music: "Modern upbeat lo-fi bounce at 120 BPM (-18dB under voice).",
            sfx_palette: ["Soft whoosh", "Pop click", "ASMR pour", "Bright chime"],
          },
          caption_style: {
            font: "Noto Sans Khmer Bold / Montserrat ExtraBold",
            placement: "Upper-middle third (above bottom caption bar)",
            animation: "Word-by-word pop highlighting power words.",
          },
          editing_recipe: [
            "Cut dead air strictly at start and end of every sentence (J-cut 0.1s early).",
            "Change visual angle or zoom crop (100%→115%) every 2 seconds.",
            "Keep captions short: 2–4 words per burst.",
            "Boost product ASMR natural sound slightly during the demo.",
            "End with a clean loopable frame back to the opening hook.",
          ],
        },
        prompts: {
          master_style: "Vertical 9:16 commercial tabletop product video, natural warm morning sunlight across travertine stone, crisp shallow depth of field, handheld micro-movement, authentic tactile textures, 30fps, photorealistic, no text overlays.",
          thumbnail_prompt: "Editorial overhead vertical photograph of [PRODUCT] on warm travertine stone beside subtle morning shadow lines, inviting neutral beige and espresso palette, clean top space for Khmer headline.",
          scene_prompts: [
            { scene: "01 · Hook Macro", duration: "3s", veo: "Extreme close-up push-in shot of [PRODUCT] revealing rich texture in warm golden morning light, subtle handheld energy, 9:16 vertical, photorealistic.", kling: "Vertical 9:16 macro product hero reveal, camera smoothly pushes toward [PRODUCT] on travertine stone, sunlight glinting across surface.", runway: "Fast dynamic dolly-in close-up of [PRODUCT], tactile droplets, warm editorial daylight, clean minimalist background." },
            { scene: "02 · Demo Action", duration: "5s", veo: "45-degree overhead shot of hands using [PRODUCT] smoothly, speed-ramped slight slow motion at peak action, warm daylight, 9:16 vertical.", kling: "Hands interacting naturally with [PRODUCT] on a sunlit neutral table, fluid motion, macro texture visibility.", runway: "Smooth overhead tabletop demo shot of hands pouring/applying [PRODUCT], clean editorial motion blur." },
            { scene: "03 · Hero Packshot CTA", duration: "4s", veo: "Clean centered hero shot of [PRODUCT] against warm softly blurred sunlit room, gentle slow zoom out leaving negative space for CTA text, 9:16 vertical.", kling: "Minimalist commercial end-card shot, [PRODUCT] centered with warm dappled light shifting subtly across background.", runway: "Slow stable zoom-out revealing [PRODUCT] centered on travertine surface, balanced commercial studio daylight." },
          ],
          capcut_preset: "Aspect: 9:16 (1080×1920) | Speed: 1.08× | Filter: Clear Warm (+12) | Sharpen: +18 | Voice +2dB | BGM -18dB",
        },
        tags: ["tiktok", "reels", "product-review", "fast-cut", "9:16"],
        usage_count: 0,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: "skill-youtube-explainer",
        slug: "youtube-modern-explainer-essay",
        title: "YouTube វីដេអូពន្យល់ចំណេះដឹងស្ទីល Modern Essay",
        title_en: "YouTube Modern Explainer Essay",
        summary: "ទម្រង់វីដេអូអប់រំ ឬវិភាគបច្ចេកវិទ្យា 6-10 នាទី ផ្អែកលើ Curiosity Gap → Framework 3 ដំណាក់កាល → ឧទាហរណ៍ជាក់ស្តែង → Takeaway។",
        summary_en: "Clean 6-10 minute YouTube educational essay blueprint built around Curiosity Gap intro, 3-act visual framework, and memorable summary.",
        platform: "youtube",
        visual_type: "talking_head",
        visual_type_source: "preset",
        category: "Education / Explainer",
        analysis_mode: "template",
        analysis_note: "Curated mobile studio preset.",
        thumbnail: "assets/thumb_explainer.jpg",
        frames: [],
        metrics: { duration_sec: 420, aspect_ratio: "16:9", resolution: "1920×1080", fps: 24, avg_cut_sec: 5.5, pacing: "Measured / Thoughtful", bpm_target: "88–102 BPM", estimated_shots: 76 },
        blueprint: {
          hook_formula: "0–20s: ចាប់ផ្ដើមដោយសំណួរធំ (Myth vs Reality) → បង្ហាញ Preview នៃអ្វីដែលអ្នកមើលនឹងយល់។",
          hook_examples: [
            "មនុស្សភាគច្រើនគិតថា [ប្រធានបទ] ដំណើរការបែបនេះ... តែការពិតវាផ្ទុយស្រឡះ។",
            "ក្នុង 7 នាទីនេះ ខ្ញុំនឹងបំបែក [ប្រធានបទ] ឲ្យងាយយល់បំផុត។",
            "មុនអ្នកចាប់ផ្ដើម [ប្រធានបទ] មានរឿង 3 យ៉ាងដែលគ្មានអ្នកណាប្រាប់។",
          ],
          structure: [
            { time: "0:00 – 0:25", stage: "Cold Open", goal: "បើកសំណួរធំ និងបញ្ជាក់សារៈសំខាន់", camera: "Desk talking-head A-cam + quick B-roll", text_overlay: "ការពិតពីក្រោយ [ប្រធានបទ]", sfx: "Ambient bass swell" },
            { time: "0:25 – 1:15", stage: "Roadmap", goal: "បង្ហាញជំហានទាំង 3 លើអេក្រង់", camera: "Minimalist diagram graphic", text_overlay: "01 · 02 · 03", sfx: "Subtle click" },
            { time: "1:15 – 5:30", stage: "3 Deep Chapters", goal: "ពន្យល់ម្ដងមួយជំហានជាមួយឧទាហរណ៍", camera: "A-cam + screen demo + B-roll", text_overlay: "Chapter lower-left card", sfx: "Warm synth transition" },
            { time: "5:30 – 6:30", stage: "Action Summary", goal: "សង្ខេបចំណុចស្នូលទាំង 3", camera: "Tighter A-cam framing", text_overlay: "សង្ខេប 3 ចំណុច", sfx: "Soft resolve" },
            { time: "6:30 – 7:00", stage: "Bridge Outro", goal: "ភ្ជាប់ទៅវីដេអូបន្ទាប់", camera: "Wide desk pullback", text_overlay: "មើលបន្ត →", sfx: "Outro chime" },
          ],
          visual_style: {
            lighting: "Softbox 45° with warm practical desk lamp rim.",
            color_grade: "Architectural teal-and-amber documentary matte film.",
            palette: ["#1E293B", "#0F766E", "#D9A05B", "#E7E5E4", "#F8FAFC"],
            framing: "16:9 widescreen with negative space for clean callouts.",
            transitions: "Straight audio-beat cuts & subtle chapter dissolves.",
          },
          audio_style: {
            voiceover: "Calm, clear studio voice (135-145 wpm) with 0.6s pauses.",
            music: "Minimalist documentary pulse (-22dB under voice).",
            sfx_palette: ["Paper slide", "Keyboard tick", "Bass transition", "Airy chime"],
          },
          caption_style: {
            font: "Noto Sans Khmer Medium + Plus Jakarta Sans",
            placement: "Lower-left chapter cards & clean subtitles",
            animation: "Smooth 240ms slide-up + fade.",
          },
          editing_recipe: [
            "Insert visual change every 5–7 seconds (diagram, B-roll, zoom).",
            "Add chapter cards for every main section.",
            "Keep graphics minimalist: 1 idea per frame.",
            "Drop music briefly before the biggest insight.",
            "Bridge directly into the next video instead of long goodbyes.",
          ],
        },
        prompts: {
          master_style: "Widescreen 16:9 modern documentary studio aesthetic, warm wood desk, soft teal and amber ambient lighting, shallow depth of field, calm architectural room, 24fps, no text.",
          thumbnail_prompt: "High-contrast 16:9 YouTube thumbnail featuring minimalist studio desk with teal rim light and amber glow on [SUBJECT], negative space on left for 3-word title.",
          scene_prompts: [
            { scene: "01 · Studio Establishing", duration: "6s", veo: "Slow cinematic slider shot across wooden creative desk toward cinema lens and glowing monitor in teal and amber tones, 24fps 16:9.", kling: "Smooth horizontal camera glide past minimal studio workstation, warm desk lamp contrasting cool daylight.", runway: "Subtle slow push-in toward focused workspace setup representing [TOPIC], moody teal-amber lighting." },
            { scene: "02 · Visual Metaphor B-Roll", duration: "5s", veo: "Minimalist overhead shot of structured notebook sketches arranged on matte slate under soft lamp light, visualizing [TOPIC], 16:9.", kling: "Studio macro shot of hand drawing clean diagram in minimalist notebook, gentle parallax focus.", runway: "Elegant slow motion B-roll visualizing [TOPIC] through clean light and shadow geometry." },
            { scene: "03 · Reflection Outro", duration: "6s", veo: "Gentle wide pullback from glowing desk setup at twilight, warm brass lamp, peaceful documentary mood, 16:9.", kling: "Slow zoom out across tidy desk at dusk, soft amber light and cool window ambience.", runway: "Wide cinematic pullback revealing quiet creative room, balanced warm-cool contrast." },
          ],
          capcut_preset: "Aspect: 16:9 (1920×1080) | FPS: 24 | Teal shadows -6 | Warm highlights +8 | BGM -22dB",
        },
        tags: ["youtube", "explainer", "education", "16:9"],
        usage_count: 0,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: "skill-facebook-story-reel",
        slug: "facebook-emotional-storytelling-reel",
        title: "Facebook Reels រឿងរ៉ាវបំផុសគំនិត និងអារម្មណ៍",
        title_en: "Facebook Emotional Storytelling Reel",
        summary: "ទម្រង់វីដេអូ 45-75 វិនាទី សម្រាប់សហគមន៍ Facebook និទានរឿងពិត ស្ទីលភាពយន្ត 35mm ដែលជំរុញឲ្យ Share និង Comment ច្រើន។",
        summary_en: "Heartfelt 45-75s storytelling reel optimized for Facebook shares & comments, pairing nostalgic 35mm film visuals with reflective voiceover.",
        platform: "facebook",
        visual_type: "ai_cinema",
        visual_type_source: "preset",
        category: "Storytelling / Brand Film",
        analysis_mode: "template",
        analysis_note: "Curated mobile studio preset.",
        thumbnail: "assets/thumb_story.jpg",
        frames: [],
        metrics: { duration_sec: 60, aspect_ratio: "9:16", resolution: "1080×1920", fps: 24, avg_cut_sec: 3.8, pacing: "Warm / Rhythmic", bpm_target: "72–86 BPM", estimated_shots: 15 },
        blueprint: {
          hook_formula: "0–4s: ចាប់ផ្ដើមដោយប្រយោគដាស់អារម្មណ៍ + សម្លេងបរិយាកាសពិត (Ambient Sound)។",
          hook_examples: [
            "មានរឿងមួយ ដែលយើងមិនដែលដឹងថាមានតម្លៃ... ទាល់តែវាក្លាយជាអនុស្សាវរីយ៍។",
            "គ្រប់ពេលខ្ញុំដើរកាត់កន្លែងនេះ ខ្ញុំតែងនឹកឃើញពាក្យមួយប្រយោគ...",
            "វាមិនមែនជាជោគជ័យធំអស្ចារ្យទេ... តែវាជាមេរៀនដែលប្តូរជីវិតខ្ញុំ។",
          ],
          structure: [
            { time: "0:00 – 0:06", stage: "Atmospheric Opening", goal: "ទាញអារម្មណ៍ចូលក្នុងឈុតឆាក", camera: "Golden-hour wide static frame", text_overlay: "ឃ្លាបើករឿងខ្លីស្អាត", sfx: "Morning ambience" },
            { time: "0:06 – 0:22", stage: "Memory & Struggle", goal: "រៀបរាប់ពេលវេលាដែលអ្នកមើលធ្លាប់ឆ្លងកាត់", camera: "Intimate handheld close-ups", text_overlay: "Clean bottom subtitles", sfx: "Soft felt piano" },
            { time: "0:22 – 0:42", stage: "Turning Point", goal: "បង្ហាញមេរៀនស្នូល", camera: "Slow dolly-in golden rays", text_overlay: "បន្ទាត់មេរៀនស្នូល", sfx: "Warm strings swell" },
            { time: "0:42 – 0:54", stage: "Warm Resolution", goal: "បញ្ចប់ដោយអារម្មណ៍កក់ក្ដៅ", camera: "Wide nostalgic veranda frame", text_overlay: "ឃ្លាចងចាំ (Quote)", sfx: "Piano chord hold" },
            { time: "0:54 – 1:00", stage: "Share / Comment Prompt", goal: "សួរសំណួរឲ្យអ្នកមើល Comment រឿងខ្លួន", camera: "Gentle fade out", text_overlay: "តើអ្នកមានរឿងបែបនេះទេ? 👇", sfx: "Ambient fade" },
          ],
          visual_style: {
            lighting: "Golden hour backlighting through tropical leaves.",
            color_grade: "35mm Kodak Portra warm honey & deep emerald film look.",
            palette: ["#2D4739", "#C68B59", "#E9D8C4", "#5C4033", "#F4EFE6"],
            framing: "Poetic vertical 9:16 framing with breathing room.",
            transitions: "Soft 8-frame dissolves & poetic L-cuts.",
          },
          audio_style: {
            voiceover: "Soft-spoken, heartfelt pacing (110-125 wpm).",
            music: "Felt piano + light acoustic guitar (-16dB).",
            sfx_palette: ["Morning birds", "Cup clink", "Soft breeze", "Vinyl crackle"],
          },
          caption_style: {
            font: "Noto Sans Khmer Regular/SemiBold",
            placement: "Lower-center with subtle shadow",
            animation: "Gentle opacity fade-in (200ms).",
          },
          editing_recipe: [
            "Play ambient sound 1.2s before first spoken word.",
            "Hold emotional close-ups 3.5–5s.",
            "Match cuts to piano chords or voice pauses.",
            "Add light organic film grain (12%).",
            "End with a reflective question for comments & shares.",
          ],
        },
        prompts: {
          master_style: "Nostalgic 35mm cinema vertical 9:16 film, Southeast Asian golden hour sunlight filtering through tropical palm leaves, warm amber and deep emerald tones, organic soft grain, poetic mood, no text.",
          thumbnail_prompt: "Warm 35mm film vertical photo of [SUBJECT] bathed in golden afternoon sunlight through green foliage, nostalgic cozy Southeast Asian atmosphere, amber and forest green palette.",
          scene_prompts: [
            { scene: "01 · Golden Hour Opening", duration: "6s", veo: "Poetic vertical 9:16 shot of late afternoon sunlight streaming through palm leaves onto a quiet cafe veranda in Southeast Asia, 35mm film grain, 24fps.", kling: "Nostalgic golden hour veranda, warm sunlight rays through plants, calm drift camera move.", runway: "Peaceful atmospheric shot of warm golden light hitting wooden textures, authentic 35mm aesthetic." },
            { scene: "02 · Intimate Detail", duration: "5s", veo: "Close-up 24fps shot of hands holding a warm cup, soft rim light, blurred emerald background, 35mm film aesthetic, 9:16.", kling: "Intimate shallow-depth close-up capturing everyday warmth in [TOPIC], golden side lighting.", runway: "Tender handheld close-up steeped in warm amber sunlight, poetic pacing." },
            { scene: "03 · Hopeful Resolution", duration: "6s", veo: "Wide golden hour pull-back framing [SUBJECT] looking calmly toward sunset along tree-lined street, deep emerald shadows, 9:16.", kling: "Serene wide closing frame in sunset glow, gentle camera pullback creating emotional closure.", runway: "Calm wide cinematic ending shot with golden light fading across peaceful veranda." },
          ],
          capcut_preset: "Aspect: 9:16 | FPS: 24 | Filter: Kodak Warm (+15) | Grain: 12 | Warmth: +14 | Piano -16dB",
        },
        tags: ["facebook", "reels", "storytelling", "35mm"],
        usage_count: 0,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
      {
        id: "skill-3d-animation-explainer",
        slug: "3d-animation-explainer-reel",
        title: "3D មានចលនា — ពន្យល់គំនិត (Pixar / Blender)",
        title_en: "3D Animation Explainer Reel",
        summary: "រូបមន្តវីដេអូ 3D មានចលនា 35–55 វិនាទី ស្ទីល Pixar / Blender ប្រើតួអង្គតូចៗគួរឲ្យស្រឡាញ់ ពន្យល់គំនិតពិបាកឲ្យងាយយល់ និងទាក់ទាញភ្នែកបំផុត។",
        summary_en: "Charming 35–55s Pixar/Blender-style 3D animated explainer blueprint turning complex ideas into engaging visual metaphors.",
        platform: "tiktok",
        visual_type: "3d_animation",
        visual_type_source: "preset",
        category: "3D Animation / Explainer",
        analysis_mode: "template",
        analysis_note: "Curated 3D animation studio preset.",
        thumbnail: "assets/thumb_3d.jpg",
        frames: [],
        metrics: { duration_sec: 45, aspect_ratio: "9:16", resolution: "1080×1920", fps: 30, avg_cut_sec: 2.8, pacing: "Playful / Smooth", bpm_target: "104–118 BPM", estimated_shots: 16 },
        blueprint: {
          hook_formula: "0–3s: បង្ហាញតួអង្គ 3D ធ្វើសកម្មភាពភ្ញាក់ផ្អើល ឬបញ្ចេញឧបករណ៍វេទមន្តភ្លាមៗ + សំណួរចាក់ដោត។",
          hook_examples: [
            "ធ្លាប់ឆ្ងល់ទេថា [ប្រធានបទ] ដំណើរការយ៉ាងម៉េចខាងក្នុង?",
            "មើលតុក្កតា 3D នេះបង្ហាញការពិតពី [ប្រធានបទ] ក្នុង 45 វិនាទី!",
            "មនុស្ស 90% មិនដឹងរឿងសម្ងាត់អំពី [ប្រធានបទ] នេះទេ...",
          ],
          structure: [
            { time: "0:00 – 0:04", stage: "3D Character Hook", goal: "ទាញភ្នែកភ្លាមដោយចលនា 3D រស់រវើក", camera: "Playful 3D whip-zoom close-up", text_overlay: "ធ្លាប់ឆ្ងល់ទេ?", sfx: "Boing pop + sparkle" },
            { time: "0:04 – 0:13", stage: "Problem Metaphor", goal: "បង្ហាញបញ្ហាជារូបភាព 3D ងាយយល់", camera: "Orbital 3D diorama pan", text_overlay: "បញ្ហាធំបំផុត...", sfx: "Soft cartoon whoosh" },
            { time: "0:13 – 0:30", stage: "3D Visual Breakdown", goal: "បំបែកដំណើរការ 3 ជំហានដោយប្លុក 3D ភ្លឺ", camera: "Smooth fly-through macro", text_overlay: "01 · 02 · 03", sfx: "Glowing chime ticks" },
            { time: "0:30 – 0:39", stage: "Aha! Reveal", goal: "បង្ហាញលទ្ធផលច្បាស់លាស់ និងរីករាយ", camera: "Gentle hero pullback", text_overlay: "ងាយយល់បំផុត!", sfx: "Bright magical ding" },
            { time: "0:39 – 0:45", stage: "CTA Loop", goal: "តួអង្គ 3D ចង្អុលទៅ Follow / Comment", camera: "Cute character wave center", text_overlay: "Follow មើលភាគបន្ត 👇", sfx: "Clean pop" },
          ],
          visual_style: {
            lighting: "Soft three-point 3D studio rim lighting with warm global illumination bounce.",
            color_grade: "Vibrant clean Pixar-inspired pastel shadows with warm coral and teal accents.",
            palette: ["#E8F1F2", "#74B9B3", "#D94826", "#F7E6CA", "#222A35"],
            framing: "Centered 9:16 3D diorama stage keeping characters inside safe zone.",
            transitions: "Object morph wipes, smooth 3D camera fly-throughs, whip-zoom pops.",
          },
          audio_style: {
            voiceover: "Friendly, curious storytelling voice (140-155 wpm).",
            music: "Playful bouncy pluck/marimba electronic bed (-18dB).",
            sfx_palette: ["Sparkle chime", "Soft boing pop", "Smooth swoosh", "Magic ding"],
          },
          caption_style: {
            font: "Noto Sans Khmer Bold + Plus Jakarta Sans",
            placement: "Upper-middle clean zone",
            animation: "Rounded soft pop-in matching character bounce",
          },
          editing_recipe: [
            "Sync every key movement/reveal with a playful pop or chime SFX.",
            "Keep character silhouette consistent across every AI scene prompt.",
            "Use soft depth-of-field blur behind the hero 3D subject.",
            "Keep camera gliding smoothly — avoid harsh shaky handheld cuts.",
            "End on a waving pose or loopable transformation back to frame 1.",
          ],
        },
        prompts: {
          master_style: "Stylized 3D animated short film, Pixar and Blender Cycles render quality, friendly expressive miniature characters, soft global illumination, tactile subsurface scattering materials, rich depth of field, vibrant warm coral and teal accents, clean composition, no text.",
          thumbnail_prompt: "Charming 3D Pixar-style frame showing a cute expressive 3D character reacting to [TOPIC] with glowing holographic elements on a sunlit pastel workbench, vibrant coral and teal accents, shallow depth of field, space for Khmer title.",
          scene_prompts: [
            { scene: "01 · 3D Hook Character", duration: "4s", veo: "Stylized 3D animated Pixar-style close-up of a cute expressive robot character presenting [TOPIC] with playful bouncing motion, glowing translucent blocks floating around, warm studio sunlight, 9:16 vertical, Blender Cycles quality.", kling: "Cute 3D animated character excitedly revealing [TOPIC] on a pastel studio desk, smooth push-in camera, rich subsurface scattering textures, 9:16.", runway: "Charming Pixar-style 3D animation opening shot featuring [TOPIC], floating pastel holographic icons, soft global illumination." },
            { scene: "02 · 3D Metaphor Demo", duration: "6s", veo: "Smooth 3D camera fly-through showing how [TOPIC] works using colorful glowing floating puzzle blocks snapping together cleanly, tactile matte clay and glass shaders, warm rim lighting, 9:16 vertical.", kling: "Isometric stylized 3D diorama illustrating [TOPIC] step by step, miniature glowing components animating smoothly into place, soft shadows.", runway: "Sleek 3D animated explainer sequence breaking down [TOPIC] into clean colorful floating modules, smooth orbital glide." },
            { scene: "03 · 3D Outro Wave", duration: "4s", veo: "Adorable 3D animated character smiling and waving warmly beside the finished glowing [TOPIC] model, clean pastel negative space for CTA text, soft warm golden rim light, 9:16 vertical.", kling: "Playful 3D animated closing frame with character gesturing toward camera next to [TOPIC], calm loopable bounce, crisp studio lighting.", runway: "Polished Pixar-style 3D ending shot pulling back smoothly from [TOPIC] and smiling mascot, warm cozy studio ambience." },
          ],
          capcut_preset: "Aspect: 9:16 (1080×1920) | FPS: 30 | Saturation: +8 | Clarity: +14 | Audio: Voice +2dB, Playful marimba BGM -18dB",
        },
        tags: ["3d", "animation", "pixar", "explainer", "tiktok"],
        usage_count: 0,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ];
  }

  function loadSkills() {
    const seeds = seedSkills();
    try {
      const raw = localStorage.getItem(STORAGE_SKILLS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          // Safely backfill visual_type on older saved skills & add new 3D preset once
          let changed = false;
          for (const item of parsed) {
            if (!item.visual_type) {
              item.visual_type = item.id === "skill-tiktok-product-fastcut"
                ? "live_action"
                : item.id === "skill-youtube-explainer"
                ? "talking_head"
                : item.id === "skill-facebook-story-reel"
                ? "ai_cinema"
                : detectVisualType(`${item.title} ${item.title_en} ${item.summary} ${item.category}`, item.platform);
              item.visual_type_source = item.visual_type_source || "auto";
              changed = true;
            }
          }
          const preset3d = seeds.find((x) => x.id === "skill-3d-animation-explainer");
          if (preset3d && !localStorage.getItem("vs_seeded_3d_v1") && !parsed.some((x) => x.id === preset3d.id)) {
            parsed.unshift(preset3d);
            localStorage.setItem("vs_seeded_3d_v1", "1");
            changed = true;
          }
          if (changed) saveSkills(parsed);
          return parsed;
        }
      }
    } catch { /* ignore */ }
    localStorage.setItem("vs_seeded_3d_v1", "1");
    saveSkills(seeds);
    return seeds;
  }

  function saveSkills(list) {
    try { localStorage.setItem(STORAGE_SKILLS, JSON.stringify(list)); } catch { /* quota fallback */ }
  }

  function loadPacks() {
    try {
      const raw = localStorage.getItem(STORAGE_PACKS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { /* ignore */ }
    return [];
  }

  function savePacks(list) {
    try { localStorage.setItem(STORAGE_PACKS, JSON.stringify(list.slice(0, 40))); } catch { /* quota */ }
  }

  function pickDefaultThumb(platform, text) {
    const l = String(text || "").toLowerCase();
    if (/product|coffee|shop|review|unbox|លក់|ផលិតផល|កាហ្វេ/.test(l)) return "assets/thumb_product.jpg";
    if (/story|life|love|inspir|រឿង|អារម្មណ៍|ជីវិត/.test(l)) return "assets/thumb_story.jpg";
    if (/tech|ai|learn|tutorial|explain|ពន្យល់|មេរៀន/.test(l)) return "assets/thumb_explainer.jpg";
    return platform === "tiktok" ? "assets/thumb_product.jpg" : platform === "facebook" ? "assets/thumb_story.jpg" : "assets/thumb_explainer.jpg";
  }

  function inferCategory(text, platform) {
    const l = String(text || "").toLowerCase();
    if (/review|unbox|buy|price|coffee|food|product|shop|លក់|ផលិតផល|ហាង|ម្ហូប/.test(l)) return "Product Review / Sales";
    if (/story|motivation|vlog|journey|life|រឿង|ជីវិត|អារម្មណ៍|ដំណើរ/.test(l)) return "Storytelling / Lifestyle";
    if (/tutorial|how to|guide|ai|tech|learn|របៀប|បង្រៀន|ពន្យល់|ចំណេះដឹង/.test(l)) return "Education / Tutorial";
    return platform === "youtube" ? "YouTube Explainer" : platform === "facebook" ? "Facebook Storytelling Reel" : "Short-Form Viral Video";
  }

  function defaultPalette(platform) {
    if (platform === "tiktok") return ["#F5EFE6", "#D94826", "#17171A", "#C89B7B", "#0F766E"];
    if (platform === "facebook") return ["#2D4739", "#C68B59", "#E9D8C4", "#5C4033", "#F4EFE6"];
    return ["#1E293B", "#0F766E", "#D9A05B", "#E7E5E4", "#F8FAFC"];
  }

  function buildBeats(dur, category) {
    const d = Math.max(15, Math.round(dur));
    const t1 = Math.max(2, Math.min(15, Math.round(d * 0.1)));
    const t2 = Math.max(t1 + 4, Math.round(d * 0.28));
    const t3 = Math.max(t2 + 6, Math.round(d * 0.7));
    const t4 = Math.max(t3 + 4, Math.round(d * 0.88));
    if (category.includes("Product")) {
      return [
        { time: `0:00 – ${formatMMSS(t1)}`, stage: "Hook / ចាប់អារម្មណ៍", goal: "បង្ហាញលទ្ធផល ឬបញ្ហាភ្លាមៗក្នុងវិនាទីដំបូង", camera: "Macro close-up push-in", text_overlay: "កុំទិញមុនមើលវីដេអូនេះ!", sfx: "Whoosh + pop" },
        { time: `${formatMMSS(t1)} – ${formatMMSS(t2)}`, stage: "Problem / បញ្ហា", goal: "រៀបរាប់បញ្ហាជាក់ស្តែងរបស់អតិថិជន", camera: "Medium eye-level jump cuts", text_overlay: "បញ្ហាធំបំផុត...", sfx: "Subtle drop" },
        { time: `${formatMMSS(t2)} – ${formatMMSS(t3)}`, stage: "Demo & Proof", goal: "បង្ហាញចំណុចខ្លាំង 3 យ៉ាងជាក់ស្តែង", camera: "45° tabletop macro", text_overlay: "✓ ទី១  ✓ ទី២  ✓ ទី៣", sfx: "ASMR sound" },
        { time: `${formatMMSS(t3)} – ${formatMMSS(t4)}`, stage: "Result / លទ្ធផល", goal: "បង្ហាញ Before/After", camera: "Clean reveal zoom-out", text_overlay: "លទ្ធផលច្បាស់ភ្លាមៗ", sfx: "Bright chime" },
        { time: `${formatMMSS(t4)} – ${formatMMSS(d)}`, stage: "CTA / អំពាវនាវ", goal: "ណែនាំឲ្យចុច Link / ឆាត / Comment", camera: "Hero packshot centered", text_overlay: "ចុចទិញ ឬ Comment 👇", sfx: "Clean pop" },
      ];
    }
    if (category.includes("Story")) {
      return [
        { time: `0:00 – ${formatMMSS(t1)}`, stage: "Atmospheric Hook", goal: "បើកបរិយាកាសអារម្មណ៍", camera: "Golden-hour wide shot", text_overlay: "ឃ្លាបើករឿងខ្លី", sfx: "Ambient sound" },
        { time: `${formatMMSS(t1)} – ${formatMMSS(t2)}`, stage: "Context / សាច់រឿង", goal: "រៀបរាប់អនុស្សាវរីយ៍ដែលអ្នកមើលយល់អារម្មណ៍", camera: "Handheld close-ups", text_overlay: "Minimal subtitles", sfx: "Soft piano" },
        { time: `${formatMMSS(t2)} – ${formatMMSS(t3)}`, stage: "Turning Point", goal: "មេរៀនស្នូល ឬចំណុចបត់", camera: "Slow dolly-in light rays", text_overlay: "មេរៀនសំខាន់...", sfx: "Strings swell" },
        { time: `${formatMMSS(t3)} – ${formatMMSS(t4)}`, stage: "Reflection", goal: "សារបំផុសគំនិតចងចាំ", camera: "Steady reflective wide shot", text_overlay: "ឃ្លាចងចាំ", sfx: "Piano hold" },
        { time: `${formatMMSS(t4)} – ${formatMMSS(d)}`, stage: "Community CTA", goal: "សំណួរឲ្យ Share/Comment", camera: "Gentle fade", text_overlay: "តើអ្នកយល់យ៉ាងណា? 👇", sfx: "Fade out" },
      ];
    }
    return [
      { time: `0:00 – ${formatMMSS(t1)}`, stage: "Curiosity Hook", goal: "លើកសំណួរធំ ឬ Myth vs Reality", camera: "Clean A-cam or crisp B-roll", text_overlay: "ការពិតដែលគួរដឹង", sfx: "Bass swell" },
      { time: `${formatMMSS(t1)} – ${formatMMSS(t2)}`, stage: "Roadmap", goal: "បង្ហាញ 3 ចំណុចសំខាន់", camera: "Structured list card", text_overlay: "01 · 02 · 03", sfx: "Soft click" },
      { time: `${formatMMSS(t2)} – ${formatMMSS(t3)}`, stage: "Core Teaching", goal: "បំបែកជា 3 ជំហានងាយយល់", camera: "A-cam + examples/screen", text_overlay: "Chapter lower-left", sfx: "Transition pad" },
      { time: `${formatMMSS(t3)} – ${formatMMSS(t4)}`, stage: "Summary", goal: "សង្ខេបចំណុចអនុវត្តភ្លាមៗ", camera: "Closer framing", text_overlay: "សង្ខេប 3 ចំណុច", sfx: "Clean resolve" },
      { time: `${formatMMSS(t4)} – ${formatMMSS(d)}`, stage: "CTA", goal: "អញ្ជើញ Save / Follow", camera: "Pullback end frame", text_overlay: "Save + Follow!", sfx: "Chime" },
    ];
  }

  async function tryOembed(url, platform) {
    let ep = "";
    if (platform === "youtube") ep = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
    if (platform === "tiktok") ep = `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
    if (!ep) return {};
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const r = await fetch(ep, { signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) return {};
      const d = await r.json();
      return {
        title: d.title || "",
        creator: d.author_name || "",
        thumbnail_url: d.thumbnail_url || "",
      };
    } catch {
      return {};
    }
  }

  function extractJson(raw) {
    let txt = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    const s = txt.indexOf("{");
    const e = txt.lastIndexOf("}");
    if (s !== -1 && e > s) return JSON.parse(txt.slice(s, e + 1));
    return JSON.parse(txt);
  }

  async function callGeminiJson(apiKey, model, promptText, framesDataUrls = []) {
    const parts = [{ text: promptText }];
    for (const url of (framesDataUrls || []).slice(0, 6)) {
      const idx = url.indexOf("base64,");
      if (idx === -1) continue;
      parts.push({ inlineData: { mimeType: "image/jpeg", data: url.slice(idx + 7) } });
    }
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { temperature: 0.45, responseMimeType: "application/json" },
        }),
      }
    );
    if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
    const body = await resp.json();
    const text = (body.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
    return extractJson(text);
  }

  async function testGeminiKey(apiKey) {
    if (!apiKey || apiKey.trim().length < 10) return { ok: false, message: "Key ខ្លីពេក ឬទទេ" };
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey.trim())}`);
      return r.ok
        ? { ok: true, message: "✓ Gemini API Key ដំណើរការបានត្រឹមត្រូវ!" }
        : { ok: false, message: `Key មិនត្រឹមត្រូវ (HTTP ${r.status})` };
    } catch (e) {
      return { ok: false, message: `មិនអាចភ្ជាប់អ៊ីនធឺណិត: ${e.message}` };
    }
  }

  function buildLocalSkill(opts) {
    const platform = opts.platform || detectPlatform(opts.url || "");
    const aspect = inferAspectRatio(opts.width, opts.height, platform);
    const dur = Math.max(15, Math.round(Number(opts.duration_sec) || (platform === "tiktok" ? 38 : platform === "facebook" ? 60 : 180)));
    const combined = [opts.title_hint, opts.filename, opts.notes, opts.url].filter(Boolean).join(" ");
    const visualType = opts.visual_type && opts.visual_type !== "auto"
      ? opts.visual_type
      : detectVisualType(combined, platform);
    const vStyle = getVideoStyle(visualType);
    const visualTypeSource = opts.visual_type && opts.visual_type !== "auto" ? "manual" : "auto";
    const category = inferCategory(combined, platform);
    const avgCut = Number(opts.avg_cut_sec) || (platform === "tiktok" ? 2.2 : platform === "facebook" ? 3.6 : 5.2);
    const pacing = avgCut <= 2.7 ? "Fast / High-Energy" : avgCut <= 4.3 ? "Balanced / Rhythmic" : "Measured / Cinematic";
    const bpm = avgCut <= 2.7 ? "116–128 BPM" : avgCut <= 4.3 ? "88–108 BPM" : "72–90 BPM";
    const cleanTitle = (opts.title_hint || "").trim() || (opts.filename ? opts.filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") : `${vStyle.label_en} · ${platform.toUpperCase()}`);
    const palette = Array.isArray(opts.palette) && opts.palette.length >= 3 ? opts.palette.slice(0, 5) : defaultPalette(platform);
    const frames = Array.isArray(opts.frames) ? opts.frames.slice(0, 6) : [];
    const thumb = opts.thumbnail || frames[0] || vStyle.thumb || pickDefaultThumb(platform, combined);
    const resLabel = opts.width && opts.height ? `${opts.width}×${opts.height}` : aspect === "9:16" ? "1080×1920" : "1920×1080";
    const fps = dur >= 90 || platform === "facebook" ? 24 : 30;

    return {
      id: `skill-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      slug: slugify(cleanTitle),
      title: `Skill: ${cleanTitle.slice(0, 56)}`,
      title_en: cleanTitle.slice(0, 56),
      summary: `រូបមន្តវីដេអូ ${vStyle.icon} ${vStyle.label_km} សម្រាប់ ${platform.toUpperCase()} (${aspect}, ~${formatMMSS(dur)}) កាត់ប្លង់មធ្យម ${avgCut.toFixed(1)}s/ប្លង់ (${pacing})។${opts.notes ? ` កំណត់ចំណាំ៖ ${opts.notes.slice(0, 120)}` : ""}`,
      summary_en: `Extracted ${vStyle.label_en} skill for ${platform.toUpperCase()} (${aspect}, ~${formatMMSS(dur)}, ${avgCut.toFixed(1)}s avg cut) ready for reuse.`,
      platform,
      visual_type: vStyle.id,
      visual_type_source: visualTypeSource,
      category: `${vStyle.label_en} · ${category}`,
      analysis_mode: frames.length ? "local_frames" : "local_heuristic",
      analysis_note: frames.length
        ? `ប្រភេទវីដេអូ៖ ${vStyle.icon} ${vStyle.label_km} (${visualTypeSource === "manual" ? "ជ្រើសរើសដោយអ្នក" : "ស្វ័យប្រវត្តិ"}) · វិភាគពី ${frames.length} Keyframes (${resLabel})។`
        : `ប្រភេទវីដេអូ៖ ${vStyle.icon} ${vStyle.label_km} (${visualTypeSource === "manual" ? "ជ្រើសរើសដោយអ្នក" : "វិភាគស្វ័យប្រវត្តិ Offline"}) — បន្ថែម Gemini Key សម្រាប់វិភាគរូបភាព AI។`,
      source: { type: opts.source_type || "url", url: opts.url || "", filename: opts.filename || "", creator: opts.creator || "" },
      thumbnail: thumb,
      frames,
      metrics: { duration_sec: dur, aspect_ratio: aspect, resolution: resLabel, fps, avg_cut_sec: Number(avgCut.toFixed(1)), pacing, bpm_target: bpm, estimated_shots: Math.max(4, Math.round(dur / avgCut)) },
      blueprint: {
        hook_formula: `0–${Math.min(4, Math.max(2, Math.round(dur * 0.1)))}s (${vStyle.label_km}): ចាប់ផ្ដើមដោយសកម្មភាពជាក់ស្តែង ឬសំណួរចាក់ដោតភ្លាមៗ រួមជាមួយអក្សរធំ 3–5 ពាក្យ (${aspect})។`,
        hook_examples: [
          `មុនអ្នកចាប់ផ្ដើម [ប្រធានបទ] សូមមើលចំណុចនេះក្នុង ${formatMMSS(dur)}!`,
          "កំហុសធំបំផុតដែលមនុស្ស 90% តែងធ្វើជាមួយ [ប្រធានបទ] គឺ...",
          "ខ្ញុំបានសាកល្បងវិធីនេះផ្ទាល់ ហើយនេះជាលទ្ធផលពិត...",
        ],
        structure: buildBeats(dur, category),
        visual_style: {
          lighting: vStyle.lighting,
          color_grade: vStyle.color_grade,
          palette,
          framing: `Optimized for ${aspect} (${resLabel}) · Style: ${vStyle.label_en}; keep key text in center 70% safe zone.`,
          transitions: vStyle.transitions,
        },
        audio_style: {
          voiceover: avgCut <= 3 ? "Energetic concise delivery; trim pauses >0.2s." : "Warm measured storytelling cadence.",
          music: `Instrumental bed matching ${bpm} (-18dB under voice).`,
          sfx_palette: ["Soft whoosh", "Pop click", "Subtle riser", "Clean chime"],
        },
        caption_style: {
          font: "Noto Sans Khmer Bold + Plus Jakarta Sans",
          placement: aspect === "9:16" ? "Center-middle safe zone" : "Lower-third clean bar",
          animation: avgCut <= 2.8 ? "Punchy 2–4 word bursts" : "Smooth fade-slide",
        },
        editing_recipe: [
          `រក្សាស្ទីលរូបភាពជា «${vStyle.label_km}» ឲ្យដូចគ្នាគ្រប់ឈុត។`,
          `Target average shot duration around ${avgCut.toFixed(1)}s.`,
          "Lead key cuts with audio (J-cut 0.1s early).",
          `Keep colors cohesive around ${palette.slice(0, 3).join(", ")}.`,
          "Close with a single clear CTA (Comment / Save / Link).",
        ],
      },
      prompts: {
        master_style: `${aspect} ${vStyle.prompt_anchor}, cohesive palette ${palette.slice(0, 3).join(", ")}, ${pacing.toLowerCase()} pacing, ${fps}fps, no text overlays, no watermarks.`,
        thumbnail_prompt: `${aspect} ${vStyle.prompt_anchor}, cover visual for [TOPIC], color accents ${palette[0]} & ${palette[1]}, clean space for Khmer headline.`,
        scene_prompts: [
          { scene: "01 · Hook Shot", duration: `${Math.min(4, Math.max(2, Math.round(dur * 0.1)))}s`, veo: `${aspect} ${vStyle.prompt_anchor}. Opening hook close-up capturing [SUBJECT] in motion, color tone ${palette[0]} & ${palette[1]}, ${fps}fps.`, kling: `${aspect} ${vStyle.label_en}: attention-grabbing opening close-up of [SUBJECT], smooth push-in.`, runway: `${aspect} ${vStyle.label_en}: engaging dolly-in hero frame showcasing [SUBJECT].` },
          { scene: "02 · Core Value", duration: "5s", veo: `${aspect} ${vStyle.prompt_anchor}. Clear mid-shot demonstrating [KEY ACTION] step by step.`, kling: `${aspect} ${vStyle.label_en}: medium shot of [KEY ACTION] unfolding smoothly.`, runway: `${aspect} ${vStyle.label_en}: clean B-roll illustrating [KEY ACTION], smooth pan.` },
          { scene: "03 · Resolution / CTA", duration: "4s", veo: `${aspect} ${vStyle.prompt_anchor}. Closing frame with [RESULT] centered, gentle pullback leaving space for CTA text, ${fps}fps.`, kling: `${aspect} ${vStyle.label_en}: concluding shot showing [RESULT], negative space for text.`, runway: `${aspect} ${vStyle.label_en}: steady zoom-out revealing [RESULT], loopable finish.` },
        ],
        capcut_preset: `Style: ${vStyle.label_en} | Aspect: ${aspect} (${resLabel}) | FPS: ${fps} | Avg Cut: ~${avgCut.toFixed(1)}s | BGM -18dB`,
      },
      tags: [platform, vStyle.id, aspect, "reusable-skill"],
      usage_count: 0,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
  }

  async function extractSkill(opts, apiKey, model) {
    let enriched = { ...opts };
    if (opts.source_type === "url" && opts.url) {
      const plat = detectPlatform(opts.url);
      enriched.platform = plat;
      const meta = await tryOembed(opts.url, plat);
      if (meta.title && !enriched.title_hint) enriched.title_hint = meta.title;
      if (meta.creator) enriched.creator = meta.creator;
      if (meta.thumbnail_url) enriched.thumbnail = meta.thumbnail_url;
    }

    const base = buildLocalSkill(enriched);
    if (apiKey && apiKey.trim().length >= 10) {
      try {
        const styleIds = VIDEO_STYLES.map((s) => s.id).join(" | ");
        const prompt = `Analyze this video reference (and any attached keyframes) and return a JSON reusable Video Creation Skill (Khmer for title/summary/hook/goals, crisp English for camera & AI video prompts).
IMPORTANT: Carefully classify the video's visual style into EXACTLY one of: ${styleIds}
(User hint visual_type: ${enriched.visual_type || "auto"})
Platform: ${base.platform} | Title: ${base.title_en} | URL: ${enriched.url || ""} | Duration: ${base.metrics.duration_sec}s | Aspect: ${base.metrics.aspect_ratio} | Palette: ${JSON.stringify(base.blueprint.visual_style.palette)} | Notes: ${enriched.notes || "None"}
Return JSON keys: visual_type, title, title_en, summary, summary_en, category, blueprint (hook_formula, hook_examples, structure[], visual_style, audio_style, caption_style, editing_recipe[]), prompts (master_style, thumbnail_prompt, scene_prompts[{scene,duration,veo,kling,runway}], capcut_preset), tags[].`;
        const ai = await callGeminiJson(apiKey.trim(), model, prompt, base.frames);
        if (ai.visual_type && VIDEO_STYLES.some((s) => s.id === ai.visual_type) && (!enriched.visual_type || enriched.visual_type === "auto")) {
          base.visual_type = ai.visual_type;
          base.visual_type_source = "gemini_ai";
        }
        if (ai.title) base.title = ai.title;
        if (ai.title_en) base.title_en = ai.title_en;
        if (ai.summary) base.summary = ai.summary;
        if (ai.summary_en) base.summary_en = ai.summary_en;
        if (ai.category) base.category = ai.category;
        if (ai.blueprint) base.blueprint = { ...base.blueprint, ...ai.blueprint };
        if (ai.prompts) base.prompts = { ...base.prompts, ...ai.prompts };
        if (Array.isArray(ai.tags)) base.tags = ai.tags;
        const detectedStyle = getVideoStyle(base.visual_type);
        base.slug = slugify(base.title_en || base.title);
        base.analysis_mode = "gemini_ai";
        base.analysis_note = `✨ វិភាគដោយ Gemini AI (${model}) · ប្រភេទវីដេអូ៖ ${detectedStyle.icon} ${detectedStyle.label_km}`;
      } catch (err) {
        base.analysis_note = `${base.analysis_note} (Gemini fallback: ${err.message})`;
      }
    }

    const list = loadSkills();
    list.unshift(base);
    saveSkills(list);
    return base;
  }

  function generateSkillMd(skill) {
    const m = skill.metrics || {};
    const bp = skill.blueprint || {};
    const vs = bp.visual_style || {};
    const au = bp.audio_style || {};
    const cs = bp.caption_style || {};
    const pr = skill.prompts || {};
    const vStyle = getVideoStyle(skill.visual_type || detectVisualType(`${skill.title} ${skill.category}`, skill.platform));
    const desc = String(skill.summary_en || skill.summary || "Reusable video skill").replace(/"/g, "'").replace(/\n/g, " ");
    const rows = (bp.structure || []).map((b) => `| \`${b.time}\` | **${b.stage}** | ${b.goal} | ${b.camera} | ${b.text_overlay} | ${b.sfx} |`).join("\n");
    const hooks = (bp.hook_examples || []).map((h) => `- ${h}`).join("\n");
    const tips = (bp.editing_recipe || []).map((r, i) => `${i + 1}. ${r}`).join("\n");
    const scenes = (pr.scene_prompts || []).map((sp) => `### ${sp.scene} (${sp.duration})\n- **Veo 3:** ${sp.veo}\n- **Kling:** ${sp.kling}\n- **Runway:** ${sp.runway}`).join("\n\n");

    return `---
name: ${skill.slug || "video-skill"}
visual_type: ${vStyle.id}
description: "${desc}"
---

# ${skill.title_en || skill.title}
> **Khmer Title:** ${skill.title}
> **Video Type / Style:** ${vStyle.icon} ${vStyle.label_km} (${vStyle.label_en})
> **Platform:** ${String(skill.platform || "").toUpperCase()} · **Aspect:** ${m.aspect_ratio || "9:16"} · **Duration:** ~${formatMMSS(m.duration_sec || 35)} · **Avg Cut:** ${m.avg_cut_sec || 2.5}s

## Core Summary
${skill.summary || ""}

## 1. Hook Formula
${bp.hook_formula || ""}

${hooks}

## 2. Timestamped Blueprint
| Time | Stage | Goal | Camera | Text Overlay | SFX |
| --- | --- | --- | --- | --- | --- |
${rows}

## 3. Visual, Audio & Editing System
- **Visual Style:** ${vStyle.icon} ${vStyle.label_km} (${vStyle.label_en})
- **Lighting:** ${vs.lighting || ""}
- **Color Grade:** ${vs.color_grade || ""}
- **Palette:** ${(vs.palette || []).join(", ")}
- **Voiceover:** ${au.voiceover || ""}
- **Music:** ${au.music || ""}
- **Captions:** ${cs.font || ""} · ${cs.placement || ""}

### Editing Checklist
${tips}

> **Preset:** \`${pr.capcut_preset || ""}\`

## 4. AI Video Prompts
### Master Style Anchor
\`\`\`text
${pr.master_style || ""}
\`\`\`

### Thumbnail Prompt
\`\`\`text
${pr.thumbnail_prompt || ""}
\`\`\`

${scenes}
`;
  }

  function khmerOverlay(idx, total, topic) {
    const clean = String(topic || "").trim();
    const short = clean.length > 34 ? (clean.slice(0, 34).split(" ").slice(0, -1).join(" ") || clean.slice(0, 34)) : clean;
    if (idx === 0) return `កុំរំលង! ${short}`;
    if (idx === total - 1) return "Save & Comment 👇";
    if (idx === 1) return "បញ្ហាធំបំផុត...";
    if (idx === 2) return `✓ ភស្តុតាងពិត · ${short}`;
    return "លទ្ធផលច្បាស់ភ្លាមៗ";
  }

  async function generateVideoPack(skill, params, apiKey, model) {
    const topic = String(params.topic || "Video Topic").trim();
    const plat = String(params.platform || skill.platform || "tiktok").toLowerCase();
    const dur = Math.max(10, Number(params.duration_sec) || skill.metrics?.duration_sec || 35);
    const lang = params.language || "bilingual";
    const cta = (params.cta || "").trim() || (lang === "en" ? "Follow & comment below 👇" : "ចុច Follow និង Comment ខាងក្រោម 👇");
    const chosenStyleId = params.visual_type || skill.visual_type || detectVisualType(`${skill.title} ${skill.category}`, plat);
    const vStyle = getVideoStyle(chosenStyleId);
    const aspect = plat === "youtube" && dur >= 90 ? "16:9" : "9:16";
    const bp = skill.blueprint || {};
    const vs = bp.visual_style || {};
    const pr = skill.prompts || {};
    const palette = vs.palette || defaultPalette(plat);

    const hooks = (bp.hook_examples || []).slice(0, 3).map((h) =>
      h.replace(/\[(?:ផលិតផល|ប្រធានបទ|សកម្មភាព|គំនិតស្មុគស្មាញ|TOPIC|PRODUCT)\]/g, topic)
    );
    const beats = (bp.structure && bp.structure.length) ? bp.structure : buildBeats(dur, skill.category || "");
    const step = dur / beats.length;

    const scenes = beats.map((b, i) => {
      const s0 = Math.round(i * step);
      const s1 = i === beats.length - 1 ? dur : Math.round((i + 1) * step);
      const vo = lang === "en"
        ? (i === 0 ? `Wait — before you try ${topic}, watch this.` : i === beats.length - 1 ? `Ready to try ${topic}? ${cta}` : `Here is why ${topic} stands out in this step.`)
        : (i === 0 ? `ឈប់សិន! ប្រសិនបើអ្នកចាប់អារម្មណ៍ ${topic} កុំរំលងវីដេអូនេះ...` : i === beats.length - 1 ? `សាកល្បងជាមួយ ${topic} ថ្ងៃនេះ! ${cta}` : i === 1 ? `មនុស្សភាគច្រើនជួបបញ្ហាដូចគ្នាពេលនិយាយដល់ ${topic}។` : `មើលចំណុចនេះផ្ទាល់! ជាមួយ ${topic} លទ្ធផលច្បាស់លឿនបំផុត។`);
      return {
        scene_no: i + 1,
        time: `${formatMMSS(s0)} – ${formatMMSS(s1)}`,
        duration_sec: Math.max(2, s1 - s0),
        stage: b.stage,
        voiceover: vo,
        visual_direction: `${vStyle.icon} [${vStyle.label_en}] ${b.camera} featuring ${topic}`,
        text_overlay: lang === "en" ? `${topic.slice(0, 26)} · ${b.stage.split("/")[0].trim()}` : khmerOverlay(i, beats.length, topic),
        sfx: b.sfx || "Soft whoosh",
        prompts: {
          veo: `${aspect} ${vStyle.prompt_anchor}. Scene (${b.stage}) about ${topic}: ${b.camera}. Palette ${palette.slice(0, 3).join(", ")}, no text overlays, no watermarks.`,
          kling: `${aspect} ${vStyle.label_en} style: ${topic}, ${b.camera}, ${vStyle.color_grade}, smooth motion.`,
          runway: `${aspect} ${vStyle.label_en} aesthetic focusing on ${topic}, ${b.camera}, ${vStyle.lighting}`,
        },
      };
    });

    const cleanTag = topic.toLowerCase().replace(/[^a-z0-9\u1780-\u17ff]+/g, "").slice(0, 18) || "video";
    const styleTag = `#${vStyle.id.replace(/_/g, "")}`;
    const hashtags = [`#${cleanTag}`, styleTag, `#${plat}`, "#cambodia", "#videocreator"];
    const pack = {
      id: `pack-${Date.now().toString(36)}`,
      skill_id: skill.id,
      skill_title: skill.title,
      visual_type: vStyle.id,
      visual_type_label: `${vStyle.icon} ${vStyle.label_km}`,
      topic,
      platform: plat,
      aspect_ratio: aspect,
      duration_sec: dur,
      language: lang,
      generation_mode: "offline_engine",
      title: `${vStyle.icon} ${topic} — ${vStyle.label_en} (${formatMMSS(dur)})`,
      hooks: hooks.length ? hooks : [`នេះជាអាថ៌កំបាំងពីក្រោយ ${topic}!`],
      thumbnail_prompt: `${aspect} ${vStyle.prompt_anchor}. Cover thumbnail for ${topic}, color accents ${palette[0]} & ${palette[1]}, clean space for Khmer headline.`,
      scenes,
      caption: lang === "en" ? `${hooks[0] || topic}\n\nStyle: ${vStyle.label_en}\n${cta}\n\n${hashtags.join(" ")}` : `${hooks[0] || topic}\n\nប្រភេទវីដេអូ៖ ${vStyle.icon} ${vStyle.label_km}\n${cta}\n\n${hashtags.join(" ")}`,
      hashtags,
      created_at: nowIso(),
    };

    if (apiKey && apiKey.trim().length >= 10) {
      try {
        const prompt = `Use this Video Creation Skill to produce a shoot-ready video pack for topic "${topic}" (${plat}, ${aspect}, ${dur}s, CTA: ${cta}).
REQUIRED VISUAL STYLE / VIDEO TYPE: ${vStyle.label_en} (${vStyle.label_km}) — "${vStyle.prompt_anchor}".
Every Veo, Kling, and Runway prompt MUST explicitly describe this exact visual style (${vStyle.label_en})!
Language rule: ${lang === "en" ? "All spoken script & captions in English." : "Hooks, voiceover, overlays & caption in fluent natural Khmer; AI prompts in crisp English."}
Skill:\n${generateSkillMd(skill)}
Return ONLY JSON: { title, hooks[3], thumbnail_prompt, scenes[{scene_no,time,duration_sec,stage,voiceover,visual_direction,text_overlay,sfx,prompts:{veo,kling,runway}}], caption, hashtags[] }`;
        const ai = await callGeminiJson(apiKey.trim(), model, prompt);
        Object.assign(pack, { ...ai, id: pack.id, skill_id: pack.skill_id, skill_title: pack.skill_title, visual_type: vStyle.id, visual_type_label: `${vStyle.icon} ${vStyle.label_km}`, topic, platform: plat, aspect_ratio: aspect, duration_sec: dur, generation_mode: `gemini_ai (${model})` });
      } catch { /* fallback seamlessly to offline pack */ }
    }

    const packs = loadPacks();
    packs.unshift(pack);
    savePacks(packs);

    const skills = loadSkills();
    const hit = skills.find((s) => s.id === skill.id);
    if (hit) { hit.usage_count = (hit.usage_count || 0) + 1; hit.updated_at = nowIso(); saveSkills(skills); }
    return pack;
  }

  function formatSrtTime(totalSeconds) {
    const msTotal = Math.max(0, Math.round(Number(totalSeconds) * 1000));
    const hrs = Math.floor(msTotal / 3600000);
    const mins = Math.floor((msTotal % 3600000) / 60000);
    const secs = Math.floor((msTotal % 60000) / 1000);
    const ms = msTotal % 1000;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  }

  function parseSceneRange(timeStr, fallbackStart, fallbackDur) {
    const matches = String(timeStr || "").match(/(\d+):(\d{2})/g);
    if (matches && matches.length >= 2) {
      const toSec = (m) => {
        const [mm, ss] = m.split(":").map(Number);
        return (mm || 0) * 60 + (ss || 0);
      };
      const start = toSec(matches[0]);
      const end = toSec(matches[1]);
      if (end > start) return [start, end];
    }
    return [fallbackStart, fallbackStart + Math.max(2, Number(fallbackDur) || 4)];
  }

  function splitSubtitleCues(text) {
    const clean = String(text || "").trim().replace(/\s+/g, " ");
    if (!clean) return [];
    if (clean.length <= 52) return [clean];
    const parts = clean.split(/(?<=[។!?,.])\s+/).filter(Boolean);
    const cues = [];
    let buf = "";
    for (const part of parts) {
      if ((buf + " " + part).trim().length <= 56) {
        buf = (buf + " " + part).trim();
      } else {
        if (buf) cues.push(buf);
        if (part.length > 62) {
          const mid = Math.ceil(part.length / 2);
          const sp = part.indexOf(" ", Math.max(10, mid - 12));
          const cut = sp > 0 && sp < part.length - 6 ? sp : mid;
          cues.push(part.slice(0, cut).trim());
          cues.push(part.slice(cut).trim());
          buf = "";
        } else {
          buf = part;
        }
      }
    }
    if (buf) cues.push(buf);
    return cues.filter(Boolean);
  }

  function generateSrt(pack) {
    const scenes = Array.isArray(pack?.scenes) ? pack.scenes : [];
    const blocks = [];
    let cursor = 0;
    let index = 1;

    for (const sc of scenes) {
      const [start, end] = parseSceneRange(sc.time, cursor, sc.duration_sec);
      cursor = end;
      const text = String(sc.voiceover || sc.text_overlay || "").trim();
      const cues = splitSubtitleCues(text);
      if (!cues.length) continue;
      const step = (end - start) / cues.length;
      cues.forEach((cue, i) => {
        const cStart = start + i * step;
        const cEnd = i === cues.length - 1 ? end : start + (i + 1) * step;
        blocks.push(`${index++}\n${formatSrtTime(cStart)} --> ${formatSrtTime(Math.max(cStart + 0.5, cEnd))}\n${cue}`);
      });
    }
    return blocks.join("\n\n") + (blocks.length ? "\n" : "");
  }

  function pcm16Base64ToWavUrl(b64, sampleRate = 24000) {
    const bin = atob(b64);
    const pcmLen = bin.length;
    const buffer = new ArrayBuffer(44 + pcmLen);
    const view = new DataView(buffer);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + pcmLen, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, pcmLen, true);
    for (let i = 0; i < pcmLen; i++) view.setUint8(44 + i, bin.charCodeAt(i));

    const blob = new Blob([buffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  }

  async function generateGeminiTtsWav(text, apiKey, voiceName = "Kore") {
    if (!apiKey || apiKey.trim().length < 10) {
      throw new Error("សូមដាក់ Gemini API Key ជាមុនសិន");
    }
    const cleanText = String(text || "").trim().slice(0, 1800);
    if (!cleanText) throw new Error("មិនមានអត្ថបទសម្រាប់បំប្លែងជាសម្លេងទេ");

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Read this naturally and expressively for a video voiceover:\n${cleanText}` }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceName || "Kore" },
              },
            },
          },
        }),
      }
    );
    if (!resp.ok) throw new Error(`Gemini TTS HTTP ${resp.status}`);
    const body = await resp.json();
    const parts = body.candidates?.[0]?.content?.parts || [];
    const inline = parts.find((p) => p.inlineData?.data)?.inlineData;
    if (!inline?.data) throw new Error("Gemini TTS returned no audio data");
    const mime = String(inline.mimeType || "");
    const rateMatch = mime.match(/rate=(\d+)/);
    const rate = rateMatch ? Number(rateMatch[1]) : 24000;
    return pcm16Base64ToWavUrl(inline.data, rate);
  }

  return {
    VIDEO_STYLES,
    getVideoStyle,
    detectVisualType,
    loadSkills,
    saveSkills,
    loadPacks,
    savePacks,
    detectPlatform,
    formatMMSS,
    extractSkill,
    generateSkillMd,
    generateVideoPack,
    generateSrt,
    generateGeminiTtsWav,
    testGeminiKey,
  };
})();
