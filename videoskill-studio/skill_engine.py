"""Core video-to-skill analysis, SKILL.md export, and video pack generation engine."""

from __future__ import annotations

import base64
import json
import os
import re
import shutil
import subprocess
import urllib.error
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

GEMINI_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def slugify(text: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").lower()).strip("-")
    if not cleaned:
        cleaned = f"video-skill-{uuid.uuid4().hex[:6]}"
    return cleaned[:48]


def detect_platform(url: str) -> str:
    lower = (url or "").lower()
    if any(k in lower for k in ["youtube.com", "youtu.be", "youtube-nocookie.com"]):
        return "youtube"
    if any(k in lower for k in ["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"]):
        return "tiktok"
    if any(k in lower for k in ["facebook.com", "fb.watch", "fb.com", "fb.gg"]):
        return "facebook"
    if "instagram.com" in lower:
        return "instagram"
    return "other"


def detect_tools() -> dict[str, Any]:
    return {
        "ffmpeg": bool(shutil.which("ffmpeg")),
        "ffprobe": bool(shutil.which("ffprobe")),
        "yt_dlp": bool(shutil.which("yt-dlp")) or _can_import("yt_dlp"),
        "gemini_env_configured": bool(os.environ.get("GEMINI_API_KEY", "").strip()),
    }


def _can_import(name: str) -> bool:
    try:
        __import__(name)
        return True
    except Exception:
        return False


def format_mmss(seconds: float | int) -> str:
    total = max(0, int(round(float(seconds or 0))))
    mins, secs = divmod(total, 60)
    return f"{mins}:{secs:02d}"


def _safe_int(val: Any) -> int | None:
    try:
        if val is None or isinstance(val, bool):
            return None
        s = str(val).strip()
        if not s or "%" in s:
            return None
        n = int(round(float(s)))
        return n if n > 0 else None
    except Exception:
        return None


def infer_aspect_ratio(width: Any, height: Any, platform: str) -> str:
    w = _safe_int(width)
    h = _safe_int(height)
    if w and h:
        ratio = w / h
        if ratio < 0.72:
            return "9:16"
        if ratio < 0.9:
            return "4:5"
        if ratio <= 1.15:
            return "1:1"
        if ratio >= 1.55:
            return "16:9"
        return f"{w}:{h}"
    if platform in ("tiktok", "facebook", "instagram"):
        return "9:16"
    return "16:9"


def fetch_url_metadata(url: str) -> dict[str, Any]:
    """Fetch public video metadata via yt-dlp (if installed) or oEmbed fallback."""
    platform = detect_platform(url)
    info: dict[str, Any] = {
        "url": url,
        "platform": platform,
        "title": "",
        "description": "",
        "creator": "",
        "duration_sec": 0,
        "width": None,
        "height": None,
        "fps": None,
        "thumbnail_url": "",
        "fetch_method": "none",
        "fetch_note": "",
    }

    # 1. Try yt-dlp CLI if installed
    if shutil.which("yt-dlp"):
        try:
            proc = subprocess.run(
                ["yt-dlp", "--dump-single-json", "--no-playlist", "--no-download", "--socket-timeout", "10", url],
                capture_output=True,
                text=True,
                timeout=22,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                data = json.loads(proc.stdout)
                info.update(
                    {
                        "title": data.get("title") or "",
                        "description": (data.get("description") or "")[:1200],
                        "creator": data.get("uploader") or data.get("channel") or "",
                        "duration_sec": _safe_int(data.get("duration")) or 0,
                        "width": _safe_int(data.get("width")),
                        "height": _safe_int(data.get("height")),
                        "fps": _safe_int(data.get("fps")),
                        "thumbnail_url": data.get("thumbnail") or "",
                        "fetch_method": "yt-dlp",
                        "fetch_note": "Extracted metadata directly via yt-dlp.",
                    }
                )
                return info
            info["fetch_note"] = "yt-dlp could not access this link (it may be private, login-protected, or network-restricted)."
        except Exception as exc:
            info["fetch_note"] = f"yt-dlp unavailable or timed out: {exc}"

    # 2. Try lightweight public oEmbed endpoints for YouTube & TikTok
    oembed_url = None
    if platform == "youtube":
        oembed_url = f"https://www.youtube.com/oembed?url={urllib.parse.quote(url, safe='')}&format=json"
    elif platform == "tiktok":
        oembed_url = f"https://www.tiktok.com/oembed?url={urllib.parse.quote(url, safe='')}"

    if oembed_url:
        try:
            req = urllib.request.Request(
                oembed_url,
                headers={"User-Agent": "Mozilla/5.0 VideoSkillStudio/1.0"},
            )
            with urllib.request.urlopen(req, timeout=8) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8", errors="replace"))
                    info.update(
                        {
                            "title": data.get("title") or "",
                            "creator": data.get("author_name") or "",
                            "thumbnail_url": data.get("thumbnail_url") or "",
                            "width": _safe_int(data.get("width")) or info["width"],
                            "height": _safe_int(data.get("height")) or info["height"],
                            "fetch_method": "oembed",
                            "fetch_note": "Fetched public metadata via oEmbed.",
                        }
                    )
                    return info
        except Exception as exc:
            if not info["fetch_note"]:
                info["fetch_note"] = f"Public metadata lookup unavailable ({type(exc).__name__}). Using smart link analysis."

    if not info["fetch_note"]:
        if platform == "facebook":
            info["fetch_note"] = (
                "Facebook links often require login/yt-dlp locally. "
                "Add notes/caption below or upload the downloaded clip for frame-by-frame analysis."
            )
        else:
            info["fetch_note"] = "Could not fetch live remote metadata. Using smart link & context analysis."

    return info


def probe_video_with_ffprobe(video_path: Path) -> dict[str, Any]:
    """Extract duration/resolution/fps using ffprobe if available."""
    if not shutil.which("ffprobe"):
        return {}
    try:
        proc = subprocess.run(
            [
                "ffprobe",
                "-v",
                "quiet",
                "-print_format",
                "json",
                "-show_format",
                "-show_streams",
                str(video_path),
            ],
            capture_output=True,
            text=True,
            timeout=15,
        )
        if proc.returncode != 0:
            return {}
        data = json.loads(proc.stdout)
        vstream = next(
            (s for s in data.get("streams", []) if s.get("codec_type") == "video"),
            {},
        )
        fmt = data.get("format", {})
        fps_str = vstream.get("r_frame_rate", "0/1")
        fps = 0
        if "/" in str(fps_str):
            num, den = fps_str.split("/", 1)
            fps = round(float(num) / max(float(den), 1.0))
        return {
            "duration_sec": round(float(fmt.get("duration") or vstream.get("duration") or 0), 1),
            "width": int(vstream.get("width") or 0) or None,
            "height": int(vstream.get("height") or 0) or None,
            "fps": fps or 30,
        }
    except Exception:
        return {}


def extract_frames_with_ffmpeg(video_path: Path, output_dir: Path, duration_sec: float, count: int = 6) -> list[str]:
    """Extract JPEG keyframes evenly across a video using ffmpeg."""
    if not shutil.which("ffmpeg") or duration_sec <= 0:
        return []
    output_dir.mkdir(parents=True, exist_ok=True)
    saved: list[str] = []
    ratios = [0.05, 0.2, 0.38, 0.56, 0.74, 0.9][:count]
    for idx, r in enumerate(ratios):
        ts = max(0.0, min(duration_sec - 0.1, duration_sec * r))
        out_file = output_dir / f"frame_{idx + 1}.jpg"
        try:
            proc = subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-ss",
                    f"{ts:.2f}",
                    "-i",
                    str(video_path),
                    "-frames:v",
                    "1",
                    "-vf",
                    "scale=480:-2",
                    "-q:v",
                    "4",
                    str(out_file),
                ],
                capture_output=True,
                timeout=15,
            )
            if proc.returncode == 0 and out_file.exists():
                saved.append(str(out_file))
        except Exception:
            continue
    return saved


def _extract_json_from_text(raw: str) -> dict[str, Any]:
    text = (raw or "").strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return json.loads(text[start : end + 1])
    return json.loads(text)


def call_gemini_json(
    api_key: str,
    prompt_text: str,
    images_b64: list[tuple[str, str]] | None = None,
    model: str = "gemini-2.5-flash",
) -> dict[str, Any]:
    """Call Gemini REST generateContent endpoint returning parsed JSON."""
    if model not in GEMINI_MODELS:
        model = "gemini-2.5-flash"

    parts: list[dict[str, Any]] = [{"text": prompt_text}]
    for mime, data_b64 in (images_b64 or [])[:8]:
        parts.append(
            {
                "inlineData": {
                    "mimeType": mime,
                    "data": data_b64,
                }
            }
        )

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.45,
            "responseMimeType": "application/json",
        },
    }

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={urllib.parse.quote(api_key, safe='')}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            body = json.loads(resp.read().decode("utf-8", errors="replace"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(f"Gemini API HTTP {exc.code}: {err_body}") from exc

    candidates = body.get("candidates") or []
    if not candidates:
        raise RuntimeError("Gemini API returned no candidates.")
    text_parts = candidates[0].get("content", {}).get("parts", [])
    combined = "".join(p.get("text", "") for p in text_parts)
    if not combined.strip():
        raise RuntimeError("Gemini API returned empty content.")
    return _extract_json_from_text(combined)


def test_gemini_key(api_key: str) -> dict[str, Any]:
    if not api_key or len(api_key.strip()) < 10:
        return {"ok": False, "message": "API Key is too short or empty."}
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={urllib.parse.quote(api_key.strip(), safe='')}"
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            if resp.status == 200:
                return {"ok": True, "message": "Gemini API Key verified and ready."}
            return {"ok": False, "message": f"Unexpected HTTP {resp.status}"}
    except urllib.error.HTTPError as exc:
        return {"ok": False, "message": f"Invalid key or access denied (HTTP {exc.code})."}
    except Exception as exc:
        return {"ok": False, "message": f"Network check failed: {exc}"}


def _pick_default_thumbnail(platform: str, hint_text: str, visual_type: str = "") -> str:
    if visual_type in ("3d_animation", "isometric_3d"):
        return "/assets/thumb_3d.jpg"
    lower = hint_text.lower()
    if any(k in lower for k in ["3d", "pixar", "blender", "animation", "cgi", "តុក្កតា 3d", "គំនូរ 3d"]):
        return "/assets/thumb_3d.jpg"
    if any(k in lower for k in ["product", "coffee", "shop", "review", "unbox", "លក់", "ផលិតផល", "កាហ្វេ"]):
        return "/assets/thumb_product.jpg"
    if any(k in lower for k in ["story", "life", "love", "inspir", "រឿង", "អារម្មណ៍", "ជីវិត"]):
        return "/assets/thumb_story.jpg"
    if any(k in lower for k in ["tech", "ai", "learn", "tutorial", "explain", "ពន្យល់", "មេរៀន"]):
        return "/assets/thumb_explainer.jpg"
    if platform == "tiktok":
        return "/assets/thumb_product.jpg"
    if platform == "facebook":
        return "/assets/thumb_story.jpg"
    return "/assets/thumb_explainer.jpg"


def _infer_category(text: str, platform: str) -> str:
    lower = text.lower()
    if any(k in lower for k in ["review", "unbox", "buy", "price", "coffee", "food", "product", "shop", "លក់", "ផលិតផល", "ហាង", "ម្ហូប"]):
        return "Product Review / Sales"
    if any(k in lower for k in ["story", "motivation", "vlog", "journey", "life", "រឿង", "ជីវិត", "អារម្មណ៍", "ដំណើរ"]):
        return "Storytelling / Lifestyle"
    if any(k in lower for k in ["tutorial", "how to", "guide", "ai", "tech", "code", "learn", "របៀប", "បង្រៀន", "ពន្យល់", "ចំណេះដឹង"]):
        return "Education / Tutorial"
    if any(k in lower for k in ["news", "trend", "update", "ព័ត៌មាន"]):
        return "Commentary / Trend"
    if platform == "youtube":
        return "YouTube Explainer"
    if platform == "facebook":
        return "Facebook Storytelling Reel"
    return "Short-Form Viral Video"


def _default_palette_for_platform(platform: str) -> list[str]:
    if platform == "tiktok":
        return ["#F5EFE6", "#D94826", "#17171A", "#C89B7B", "#0F766E"]
    if platform == "facebook":
        return ["#2D4739", "#C68B59", "#E9D8C4", "#5C4033", "#F4EFE6"]
    return ["#1E293B", "#0F766E", "#D9A05B", "#E7E5E4", "#F8FAFC"]


def _build_timeline_beats(duration_sec: float, platform: str, category: str) -> list[dict[str, str]]:
    dur = max(15, int(round(duration_sec or (35 if platform == "tiktok" else 60 if platform == "facebook" else 180))))
    t1 = max(2, min(15, round(dur * 0.1)))
    t2 = max(t1 + 4, round(dur * 0.28))
    t3 = max(t2 + 6, round(dur * 0.7))
    t4 = max(t3 + 4, round(dur * 0.88))

    if "Product" in category:
        return [
            {
                "time": f"{format_mmss(0)} – {format_mmss(t1)}",
                "stage": "Hook / ចាប់អារម្មណ៍",
                "goal": "បង្ហាញលទ្ធផល ឬបញ្ហាភ្លាមៗក្នុងវិនាទីដំបូង ដើម្បីបញ្ឈប់ការ Scroll",
                "camera": "Macro close-up handheld push-in",
                "text_overlay": "កុំទិញមុនមើលវីដេអូនេះ!",
                "sfx": "Whoosh + pop hit",
            },
            {
                "time": f"{format_mmss(t1)} – {format_mmss(t2)}",
                "stage": "Problem / បញ្ហា",
                "goal": "រៀបរាប់បញ្ហាជាក់ស្តែងដែលអតិថិជនជួបប្រទះប្រចាំថ្ងៃ",
                "camera": "Eye-level medium shot with snappy jump cuts",
                "text_overlay": "បញ្ហាដែលមនុស្សភាគច្រើនជួប",
                "sfx": "Subtle beat drop",
            },
            {
                "time": f"{format_mmss(t2)} – {format_mmss(t3)}",
                "stage": "Demo & Proof / បង្ហាញការប្រើ",
                "goal": "បង្ហាញចំណុចខ្លាំង 3 យ៉ាងដោយរូបភាពជាក់ស្តែង (Show, don't just tell)",
                "camera": "45° tabletop + crisp detail inserts",
                "text_overlay": "✓ ចំណុចទី១  ✓ ចំណុចទី២  ✓ ចំណុចទី៣",
                "sfx": "Crisp ASMR product sound",
            },
            {
                "time": f"{format_mmss(t3)} – {format_mmss(t4)}",
                "stage": "Result / លទ្ធផល",
                "goal": "បង្ហាញ Before / After និងអត្ថប្រយោជន៍ច្បាស់លាស់",
                "camera": "Clean reveal zoom-out",
                "text_overlay": "លទ្ធផលច្បាស់ភ្លាមៗ",
                "sfx": "Bright chime",
            },
            {
                "time": f"{format_mmss(t4)} – {format_mmss(dur)}",
                "stage": "CTA / អំពាវនាវ",
                "goal": "ណែនាំឲ្យចុច Link / ឆាត / Comment ដើម្បីទទួលការផ្តល់ជូន",
                "camera": "Centered hero packshot with negative space",
                "text_overlay": "ចុចទិញ ឬ Comment 👇",
                "sfx": "Clean outro pop",
            },
        ]

    if "Story" in category:
        return [
            {
                "time": f"{format_mmss(0)} – {format_mmss(t1)}",
                "stage": "Atmospheric Hook / បើកឈុត",
                "goal": "បើកបរិយាកាសអារម្មណ៍ និងប្រយោគដាស់ការចងចាំ",
                "camera": "Slow golden-hour establishing frame",
                "text_overlay": "ឃ្លាបើករឿងខ្លីស្អាត",
                "sfx": "Real ambient environment sound",
            },
            {
                "time": f"{format_mmss(t1)} – {format_mmss(t2)}",
                "stage": "Context / សាច់រឿងដើម",
                "goal": "រៀបរាប់ស្ថានភាពដើម ឬអនុស្សាវរីយ៍ដែលអ្នកមើលអាចយល់អារម្មណ៍បាន",
                "camera": "Intimate handheld close-ups",
                "text_overlay": "Minimal subtitles bottom-center",
                "sfx": "Soft felt piano enters",
            },
            {
                "time": f"{format_mmss(t2)} – {format_mmss(t3)}",
                "stage": "Turning Point / ចំណុចបត់",
                "goal": "នាំមកនូវមេរៀនស្នូល ឬការផ្លាស់ប្តូរអារម្មណ៍",
                "camera": "Slow dolly-in with natural light rays",
                "text_overlay": "មេរៀនសំខាន់បំផុត...",
                "sfx": "Warm strings swell",
            },
            {
                "time": f"{format_mmss(t3)} – {format_mmss(t4)}",
                "stage": "Reflection / សារចុងក្រោយ",
                "goal": "សង្ខេបសារបំផុសគំនិតជាប្រយោគចងចាំ",
                "camera": "Steady wide reflective shot",
                "text_overlay": "ឃ្លាចងចាំ (Key Quote)",
                "sfx": "Piano chord holds gently",
            },
            {
                "time": f"{format_mmss(t4)} – {format_mmss(dur)}",
                "stage": "Community Prompt / ចែករំលែក",
                "goal": "សួរសំណួរឲ្យអ្នកមើល Comment ឬ Share",
                "camera": "Gentle slow fade frame",
                "text_overlay": "តើអ្នកយល់យ៉ាងណា? Comment 👇",
                "sfx": "Ambient fade-out",
            },
        ]

    return [
        {
            "time": f"{format_mmss(0)} – {format_mmss(t1)}",
            "stage": "Curiosity Hook / ចាប់អារម្មណ៍",
            "goal": "លើកសំណួរធំ ឬ Myth vs Reality ដើម្បីទាក់ទាញការចង់ដឹង",
            "camera": "Clean talking-head or crisp B-roll hook",
            "text_overlay": "ការពិតដែលអ្នកគួរដឹង",
            "sfx": "Subtle bass swell",
        },
        {
            "time": f"{format_mmss(t1)} – {format_mmss(t2)}",
            "stage": "Roadmap / ទិដ្ឋភាពទូទៅ",
            "goal": "ប្រាប់ឲ្យច្បាស់ថាអ្នកមើលនឹងទទួលបាន 3 ចំណុចអ្វីខ្លះ",
            "camera": "Structured on-screen list card",
            "text_overlay": "01 · 02 · 03",
            "sfx": "Soft click per point",
        },
        {
            "time": f"{format_mmss(t2)} – {format_mmss(t3)}",
            "stage": "Core Teaching / ពន្យល់ស៊ីជម្រៅ",
            "goal": "បំបែកគំនិតជា 3 ជំហានងាយយល់ ជាមួយឧទាហរណ៍ជាក់ស្តែង",
            "camera": "Alternating A-cam + visual examples/screen",
            "text_overlay": "Chapter label lower-left",
            "sfx": "Smooth transition pad",
        },
        {
            "time": f"{format_mmss(t3)} – {format_mmss(t4)}",
            "stage": "Action Summary / សង្ខេប",
            "goal": "បូកសរុបចំណុចអនុវត្តដែលអាចធ្វើបានភ្លាមៗ",
            "camera": "Closer focused framing",
            "text_overlay": "សង្ខេប 3 ចំណុចស្នូល",
            "sfx": "Music resolves cleanly",
        },
        {
            "time": f"{format_mmss(t4)} – {format_mmss(dur)}",
            "stage": "CTA / ជំហានបន្ទាប់",
            "goal": "អញ្ជើញឲ្យ Save, Subscribe ឬមើលវីដេអូពាក់ព័ន្ធបន្ត",
            "camera": "Pull-back end frame",
            "text_overlay": "Save ទុកអនុវត្ត + Follow!",
            "sfx": "Clean chime",
        },
    ]


def build_skill_with_local_engine(
    *,
    source_type: str,
    platform: str,
    url: str = "",
    filename: str = "",
    title_hint: str = "",
    creator: str = "",
    notes: str = "",
    duration_sec: float = 0,
    width: int | None = None,
    height: int | None = None,
    fps: int | None = None,
    palette: list[str] | None = None,
    avg_cut_sec: float | None = None,
    saved_frames: list[str] | None = None,
    thumbnail: str = "",
    fetch_note: str = "",
    visual_type: str = "auto",
) -> dict[str, Any]:
    """Build a complete grounded Video Creation Skill without requiring an API key."""
    aspect_ratio = infer_aspect_ratio(width, height, platform)
    if duration_sec <= 0:
        duration_sec = 38 if platform == "tiktok" else 60 if platform == "facebook" else 180
    dur = int(round(duration_sec))
    fps = int(fps or (24 if dur >= 90 or platform == "facebook" else 30))
    if not width or not height:
        if aspect_ratio == "9:16":
            res_label = "1080×1920"
        elif aspect_ratio == "1:1":
            res_label = "1080×1080"
        elif aspect_ratio == "4:5":
            res_label = "1080×1350"
        else:
            res_label = "1920×1080"
    else:
        res_label = f"{width}×{height}"

    combined_text = " ".join(filter(None, [title_hint, filename, notes, url]))
    requested_vt = (visual_type or "auto").strip()
    valid_ids = {st["id"] for st in VIDEO_STYLES}
    if requested_vt and requested_vt != "auto" and requested_vt in valid_ids:
        resolved_vt = requested_vt
        vt_source = "user_selected"
    else:
        resolved_vt = detect_visual_type(combined_text, platform)
        vt_source = "auto_detected"
    v_style = get_video_style(resolved_vt)

    category = _infer_category(combined_text, platform)
    if resolved_vt not in ("live_action", "talking_head") and v_style["label_en"] not in category:
        category = f"{v_style['label_en']} / {category.split('/')[0].strip()}"

    if avg_cut_sec is None or avg_cut_sec <= 0:
        avg_cut_sec = 2.2 if platform == "tiktok" else 3.6 if platform == "facebook" else 5.2
    avg_cut_sec = round(float(avg_cut_sec), 1)
    estimated_shots = max(4, int(round(dur / max(avg_cut_sec, 1.0))))
    pacing = (
        "Fast / High-Energy"
        if avg_cut_sec <= 2.7
        else "Balanced / Rhythmic"
        if avg_cut_sec <= 4.3
        else "Measured / Cinematic"
    )
    bpm_target = "116–128 BPM" if avg_cut_sec <= 2.7 else "88–108 BPM" if avg_cut_sec <= 4.3 else "72–90 BPM"

    clean_title = (title_hint or "").strip()
    if not clean_title and filename:
        clean_title = Path(filename).stem.replace("_", " ").replace("-", " ").title()
    if not clean_title:
        plat_names = {"youtube": "YouTube", "tiktok": "TikTok", "facebook": "Facebook", "instagram": "Instagram"}
        clean_title = f"{plat_names.get(platform, 'Social')} {v_style['label_en']}"

    short_label = clean_title[:58]
    skill_title_km = f"Skill: {short_label}"
    skill_id = f"skill-{uuid.uuid4().hex[:10]}"
    use_palette = [c for c in (palette or []) if re.match(r"^#[0-9A-Fa-f]{6}$", c)][:5]
    if len(use_palette) < 3:
        use_palette = _default_palette_for_platform(platform)

    thumb = thumbnail or (saved_frames[0] if saved_frames else _pick_default_thumbnail(platform, combined_text, resolved_vt))
    beats = _build_timeline_beats(dur, platform, category)

    note_suffix = f" ផ្អែកលើកំណត់ចំណាំ៖ {notes[:160]}" if notes else ""
    summary_km = (
        f"ប្រភេទវីដេអូ៖ {v_style['icon']} {v_style['label_km']} · រូបមន្ត {platform.upper()} "
        f"({aspect_ratio}, ~{format_mmss(dur)}) ស្ទីល {category} កាត់ប្លង់មធ្យម {avg_cut_sec}s/ប្លង់ ({pacing})។{note_suffix}"
    )
    summary_en = (
        f"Video Type: {v_style['label_en']} — Extracted {platform.upper()} {category} skill ({aspect_ratio}, ~{format_mmss(dur)}, "
        f"{avg_cut_sec}s avg cut, {pacing} pacing) ready for script generation and AI video prompts."
    )

    color_mood = (
        "Clean warm-balanced grade derived from the sampled video palette."
        if saved_frames
        else f"Cohesive color grade tuned for {v_style['label_en']} on mobile HDR screens."
    )

    skill = {
        "id": skill_id,
        "slug": slugify(clean_title),
        "title": skill_title_km,
        "title_en": short_label,
        "summary": summary_km,
        "summary_en": summary_en,
        "platform": platform,
        "visual_type": resolved_vt,
        "visual_type_source": vt_source,
        "category": category,
        "analysis_mode": "local_frames" if saved_frames else "local_heuristic",
        "analysis_note": fetch_note or (
            f"Detected type: {v_style['icon']} {v_style['label_km']}. Analyzed directly from real extracted video frames, resolution, duration, and color palette."
            if saved_frames
            else f"Detected type: {v_style['icon']} {v_style['label_km']}. Analyzed locally from video metadata & notes. Add a Gemini API Key in Settings for deep multimodal AI vision & transcript analysis."
        ),
        "source": {
            "type": source_type,
            "url": url,
            "filename": filename,
            "creator": creator or ("Local Video File" if source_type == "upload" else f"{platform.title()} Link"),
        },
        "thumbnail": thumb,
        "frames": saved_frames or [],
        "metrics": {
            "duration_sec": dur,
            "aspect_ratio": aspect_ratio,
            "resolution": res_label,
            "fps": fps,
            "avg_cut_sec": avg_cut_sec,
            "pacing": pacing,
            "bpm_target": bpm_target,
            "estimated_shots": estimated_shots,
        },
        "blueprint": {
            "hook_formula": (
                f"0–{min(4, max(2, round(dur * 0.1)))}s: ចាប់ផ្ដើមដោយសកម្មភាពជាក់ស្តែង ឬសំណួរចាក់ដោតភ្លាមៗ "
                f"រួមជាមួយអក្សរធំខ្លី 3–5 ពាក្យនៅក្នុងតំបន់សុវត្ថិភាព ({aspect_ratio})។"
            ),
            "hook_examples": [
                f"មុនអ្នកចាប់ផ្ដើម [ប្រធានបទ] សូមមើលចំណុចសំខាន់នេះក្នុង {format_mmss(dur)}!",
                "កំហុសធំបំផុតដែលមនុស្ស 90% តែងធ្វើជាមួយ [ប្រធានបទ] គឺ...",
                "ខ្ញុំបានសាកល្បងវិធីនេះផ្ទាល់ ហើយនេះជាលទ្ធផលពិត...",
            ],
            "structure": beats,
            "visual_style": {
                "lighting": "Soft directional natural light with crisp subject separation and clean highlights.",
                "color_grade": color_mood,
                "palette": use_palette,
                "framing": f"Optimized for {aspect_ratio} ({res_label}); keep key text & faces inside the center 70% safe zone.",
                "transitions": (
                    "Snappy J-cuts and punch-in zooms on beats."
                    if avg_cut_sec <= 2.8
                    else "Clean audio-led L-cuts with subtle match cuts between ideas."
                ),
            },
            "audio_style": {
                "voiceover": (
                    "Clear, natural energetic delivery; tighten pauses >0.2s for high retention."
                    if avg_cut_sec <= 3.0
                    else "Warm, measured storytelling cadence with purposeful 0.5s pauses on key insights."
                ),
                "music": f"Instrumental bed matching {bpm_target}, mixed at -18dB under dialogue.",
                "sfx_palette": ["Soft whoosh", "Crisp pop click", "Subtle transition riser", "Clean chime"],
            },
            "caption_style": {
                "font": "Noto Sans Khmer Bold + Plus Jakarta Sans",
                "placement": "Center-middle safe zone (9:16)" if aspect_ratio == "9:16" else "Lower-third clean bar (16:9)",
                "animation": "Punchy word burst (short 2–4 word phrases)" if avg_cut_sec <= 2.8 else "Smooth 220ms fade-slide",
            },
            "editing_recipe": [
                f"Target average shot duration around {avg_cut_sec}s (~{estimated_shots} shots total).",
                "Lead key cuts with audio (J-cut 0.1s early) so pacing flows seamlessly.",
                f"Keep visual palette cohesive around {', '.join(use_palette[:3])}.",
                "Hook viewers visually inside the first 2 seconds before any logo or intro card.",
                "Close with a clear single action: Comment, Save, Share, or Click link.",
            ],
        },
        "prompts": {
            "master_style": (
                f"{v_style['prompt_anchor']}, {aspect_ratio} {platform.upper()} {category.lower()} video, cohesive palette "
                f"{', '.join(use_palette[:3])}, {pacing.lower()} camera energy, {fps}fps, no text overlays, no watermarks."
            ),
            "thumbnail_prompt": (
                f"{v_style['prompt_anchor']}. High-clarity {aspect_ratio} cover frame for [TOPIC], "
                f"color accents matching {use_palette[0]} and {use_palette[1]}, strong single focal point "
                f"with clean negative space for Khmer headline typography."
            ),
            "scene_prompts": [
                {
                    "scene": "01 · Hook Shot",
                    "duration": f"{min(4, max(2, round(dur * 0.1)))}s",
                    "veo": f"{v_style['prompt_anchor']}. Dynamic {aspect_ratio} close-up opening shot capturing [SUBJECT/HOOK] immediately in motion, color tone {use_palette[0]} & {use_palette[1]}, {fps}fps.",
                    "kling": f"{v_style['prompt_anchor']}. {aspect_ratio} attention-grabbing opening close-up of [SUBJECT], smooth camera push-in, rich tactile textures.",
                    "runway": f"{v_style['prompt_anchor']}. Fast engaging dolly-in hero frame showcasing [SUBJECT], clean uncluttered background.",
                },
                {
                    "scene": "02 · Core Action / Value",
                    "duration": "5s",
                    "veo": f"{v_style['prompt_anchor']}. Clear mid-shot demonstrating [KEY ACTION/CONCEPT], steady intentional movement, crisp detail matching {use_palette[2] if len(use_palette) > 2 else use_palette[0]}, {aspect_ratio}.",
                    "kling": f"{v_style['prompt_anchor']}. Medium shot of [KEY ACTION/CONCEPT] unfolding smoothly, balanced framing for {platform.upper()}.",
                    "runway": f"{v_style['prompt_anchor']}. Clean storytelling sequence illustrating [KEY ACTION/CONCEPT], smooth camera pan, cohesive palette.",
                },
                {
                    "scene": "03 · Resolution / CTA",
                    "duration": "4s",
                    "veo": f"{v_style['prompt_anchor']}. Polished {aspect_ratio} closing frame with [SUBJECT/RESULT] cleanly centered, gentle camera pullback creating open space for end-card CTA text, {fps}fps.",
                    "kling": f"{v_style['prompt_anchor']}. Clean concluding shot showing [SUBJECT/RESULT], subtle calm motion, color grade {use_palette[0]}, clear negative space for overlay text.",
                    "runway": f"{v_style['prompt_anchor']}. Steady slow zoom-out revealing [SUBJECT/RESULT], refined finish, ideal loopable ending.",
                },
            ],
            "capcut_preset": (
                f"Type: {v_style['label_en']} | Aspect: {aspect_ratio} ({res_label}) | FPS: {fps} | "
                f"Avg Cut: ~{avg_cut_sec}s | Filter: Warm Editorial (+10) | Contrast: +8 | "
                f"Audio: Voice +2dB, BGM -18dB ({bpm_target}), Auto Ducking ON."
            ),
        },
        "tags": sorted(
            list(
                {
                    platform,
                    resolved_vt.replace("_", "-"),
                    aspect_ratio,
                    slugify(category).split("-")[0],
                    "fast-cut" if avg_cut_sec <= 2.8 else "story-paced",
                    "reusable-skill",
                }
            )
        ),
        "usage_count": 0,
        "created_at": utc_now_iso(),
        "updated_at": utc_now_iso(),
    }
    return skill


def build_skill_with_gemini(
    *,
    api_key: str,
    model: str,
    source_type: str,
    platform: str,
    url: str = "",
    filename: str = "",
    title_hint: str = "",
    creator: str = "",
    notes: str = "",
    duration_sec: float = 0,
    width: int | None = None,
    height: int | None = None,
    fps: int | None = None,
    palette: list[str] | None = None,
    avg_cut_sec: float | None = None,
    images_b64: list[tuple[str, str]] | None = None,
    saved_frames: list[str] | None = None,
    thumbnail: str = "",
    fetch_note: str = "",
    visual_type: str = "auto",
) -> dict[str, Any]:
    """Use Gemini Multimodal API to extract a deep reusable Video Creation Skill."""
    base_skill = build_skill_with_local_engine(
        source_type=source_type,
        platform=platform,
        url=url,
        filename=filename,
        title_hint=title_hint,
        creator=creator,
        notes=notes,
        duration_sec=duration_sec,
        width=width,
        height=height,
        fps=fps,
        palette=palette,
        avg_cut_sec=avg_cut_sec,
        saved_frames=saved_frames,
        thumbnail=thumbnail,
        fetch_note=fetch_note,
        visual_type=visual_type,
    )

    style_ids = [st["id"] for st in VIDEO_STYLES]
    style_guide = ", ".join(f"{st['id']} ({st['label_en']})" for st in VIDEO_STYLES)
    vt_hint = (
        f"User explicitly specified visual_type='{visual_type}' — keep it."
        if visual_type and visual_type != "auto" and visual_type in style_ids
        else f"Classify visual_type accurately from: {style_guide}"
    )

    prompt = f"""You are an expert viral video director, editor, and AI prompt architect.
Analyze this video reference and return a JSON object defining a REUSABLE Video Creation Skill so creators can recreate the exact style, structure, pacing, and aesthetic for NEW topics.

Reference Metadata:
- Source Type: {source_type}
- Platform: {platform}
- URL: {url}
- Title/Filename: {title_hint or filename}
- Creator: {creator}
- Duration (sec): {base_skill['metrics']['duration_sec']}
- Aspect Ratio: {base_skill['metrics']['aspect_ratio']} ({base_skill['metrics']['resolution']})
- FPS: {base_skill['metrics']['fps']}
- Sampled Color Palette: {base_skill['blueprint']['visual_style']['palette']}
- Estimated Avg Cut (sec): {base_skill['metrics']['avg_cut_sec']}
- Visual Type Hint: {vt_hint}
- Extra User Notes / Transcript: {notes or 'None'}

Inspect any attached video keyframes closely!
Return ONLY valid JSON matching this schema (write Khmer explanations clearly for title/summary/hook/structure goals/editing_recipe, and keep technical camera/lighting/AI video prompts in crisp English):
{{
  "title": "Short catchy Khmer skill title",
  "title_en": "Short English skill title",
  "summary": "2-sentence Khmer summary of why this video format works and explicitly name the video type",
  "summary_en": "2-sentence English summary explicitly naming the video type",
  "visual_type": "one of: {' | '.join(style_ids)}",
  "category": "e.g. 3D Animation / Explainer | Product Review / Sales | Storytelling / Reel",
  "metrics": {{
    "avg_cut_sec": 2.3,
    "pacing": "Fast / High-Energy or Balanced / Rhythmic or Measured / Cinematic",
    "bpm_target": "116-126 BPM",
    "estimated_shots": 14
  }},
  "blueprint": {{
    "hook_formula": "Detailed Khmer hook formula (0-3s)",
    "hook_examples": ["Khmer hook template 1 with [TOPIC]", "Khmer hook template 2", "Khmer hook template 3"],
    "structure": [
      {{
        "time": "0:00 – 0:03",
        "stage": "Hook",
        "goal": "Khmer description of goal",
        "camera": "English camera & movement direction",
        "text_overlay": "Suggested overlay text",
        "sfx": "Sound effect cue"
      }}
    ],
    "visual_style": {{
      "lighting": "Specific lighting setup",
      "color_grade": "Specific film/color grading description",
      "palette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4", "#HEX5"],
      "framing": "Composition & safe zone guide",
      "transitions": "Transition technique"
    }},
    "audio_style": {{
      "voiceover": "Delivery pace & tone",
      "music": "BGM vibe & dB mix",
      "sfx_palette": ["sfx 1", "sfx 2", "sfx 3"]
    }},
    "caption_style": {{
      "font": "Recommended Khmer/English font pairing",
      "placement": "Exact safe placement",
      "animation": "Caption animation style"
    }},
    "editing_recipe": ["Actionable editing tip 1", "tip 2", "tip 3", "tip 4", "tip 5"]
  }},
  "prompts": {{
    "master_style": "Universal AI video style anchor prompt in English matching the exact visual_type, aspect ratio and color tone",
    "thumbnail_prompt": "Cover/thumbnail prompt with [TOPIC] placeholder matching visual_type",
    "scene_prompts": [
      {{
        "scene": "01 · Hook Shot",
        "duration": "3s",
        "veo": "Veo 3 prompt using [TOPIC] / [SUBJECT]",
        "kling": "Kling prompt using [TOPIC] / [SUBJECT]",
        "runway": "Runway prompt using [TOPIC] / [SUBJECT]"
      }}
    ],
    "capcut_preset": "Concise CapCut/Premiere preset string"
  }},
  "tags": ["tag1", "tag2", "tag3", "tag4"]
}}
Ensure at least 5 structure beats and 3 scene_prompts."""

    ai_data = call_gemini_json(api_key, prompt, images_b64=images_b64, model=model)

    # Merge safely into base_skill
    for key in ("title", "title_en", "summary", "summary_en", "category"):
        if ai_data.get(key):
            base_skill[key] = str(ai_data[key])
    if (not visual_type or visual_type == "auto") and ai_data.get("visual_type") in style_ids:
        base_skill["visual_type"] = str(ai_data["visual_type"])
        base_skill["visual_type_source"] = "gemini_ai"
    v_style = get_video_style(base_skill.get("visual_type"))
    base_skill["slug"] = slugify(base_skill["title_en"] or base_skill["title"])
    base_skill["analysis_mode"] = "gemini_ai"
    base_skill["analysis_note"] = (
        f"Type: {v_style['icon']} {v_style['label_km']} · Deeply analyzed with {model}"
        + (f" using {len(images_b64)} extracted video keyframes." if images_b64 else " from metadata & notes.")
    )

    if isinstance(ai_data.get("metrics"), dict):
        for k in ("avg_cut_sec", "pacing", "bpm_target", "estimated_shots"):
            if ai_data["metrics"].get(k):
                base_skill["metrics"][k] = ai_data["metrics"][k]

    if isinstance(ai_data.get("blueprint"), dict):
        bp = ai_data["blueprint"]
        for k in ("hook_formula", "hook_examples", "structure", "visual_style", "audio_style", "caption_style", "editing_recipe"):
            if bp.get(k):
                base_skill["blueprint"][k] = bp[k]

    if isinstance(ai_data.get("prompts"), dict):
        pr = ai_data["prompts"]
        for k in ("master_style", "thumbnail_prompt", "scene_prompts", "capcut_preset"):
            if pr.get(k):
                base_skill["prompts"][k] = pr[k]

    if isinstance(ai_data.get("tags"), list) and ai_data["tags"]:
        base_skill["tags"] = [str(t) for t in ai_data["tags"][:8]]

    return base_skill


def generate_skill_markdown(skill: dict[str, Any]) -> str:
    """Export a clean, valid SKILL.md with YAML frontmatter for AI Agents."""
    m = skill.get("metrics", {})
    bp = skill.get("blueprint", {})
    vs = bp.get("visual_style", {})
    au = bp.get("audio_style", {})
    cs = bp.get("caption_style", {})
    pr = skill.get("prompts", {})

    safe_desc = (skill.get("summary_en") or skill.get("summary") or "Reusable video production skill.").replace('"', "'").replace("\n", " ")
    v_style = get_video_style(skill.get("visual_type") or detect_visual_type(f"{skill.get('title','')} {skill.get('category','')}", skill.get("platform", "tiktok")))

    structure_rows = "\n".join(
        f"| `{b.get('time', '')}` | **{b.get('stage', '')}** | {b.get('goal', '')} | {b.get('camera', '')} | {b.get('text_overlay', '')} | {b.get('sfx', '')} |"
        for b in bp.get("structure", [])
    )
    hooks_md = "\n".join(f"- {h}" for h in bp.get("hook_examples", []))
    recipe_md = "\n".join(f"{i+1}. {r}" for i, r in enumerate(bp.get("editing_recipe", [])))
    sfx_list = ", ".join(au.get("sfx_palette", []))
    palette_str = ", ".join(vs.get("palette", []))

    prompts_md = []
    for sp in pr.get("scene_prompts", []):
        prompts_md.append(
            f"### {sp.get('scene', 'Scene')} ({sp.get('duration', '')})\n"
            f"- **Veo 3:** {sp.get('veo', '')}\n"
            f"- **Kling:** {sp.get('kling', '')}\n"
            f"- **Runway:** {sp.get('runway', '')}"
        )

    return f"""---
name: {skill.get('slug', 'video-skill')}
description: "{safe_desc}"
visual_type: {v_style['id']}
---

# {skill.get('title_en') or skill.get('title')}
> **Khmer Title:** {skill.get('title')}
> **Video Type / Style:** {v_style['icon']} {v_style['label_km']} ({v_style['label_en']})
> **Platform:** {str(skill.get('platform', 'video')).upper()} · **Category:** {skill.get('category', 'General')} · **Aspect:** {m.get('aspect_ratio', '9:16')} ({m.get('resolution', '')}) · **Duration:** ~{format_mmss(m.get('duration_sec', 35))} · **Avg Cut:** {m.get('avg_cut_sec', 2.5)}s ({m.get('pacing', '')})

## When to Use This Skill
Use this skill whenever the user wants to plan, script, direct, edit, or generate AI video prompts for a new video following this exact retention structure, pacing, color grade, and storytelling style.

## Core Summary
{skill.get('summary', '')}

{skill.get('summary_en', '')}

## 1. Hook Formula
{bp.get('hook_formula', '')}

### Reusable Hook Templates
{hooks_md}

## 2. Timestamped Video Blueprint
| Time | Stage | Goal | Camera / Visual | Text Overlay | SFX |
| --- | --- | --- | --- | --- | --- |
{structure_rows}

## 3. Visual, Color & Editing System
- **Lighting:** {vs.get('lighting', '')}
- **Color Grade:** {vs.get('color_grade', '')}
- **Palette:** {palette_str}
- **Framing & Safe Zone:** {vs.get('framing', '')}
- **Transitions:** {vs.get('transitions', '')}
- **Voiceover:** {au.get('voiceover', '')}
- **Music Bed:** {au.get('music', '')} ({m.get('bpm_target', '')})
- **SFX Palette:** {sfx_list}
- **Captions:** {cs.get('font', '')} · {cs.get('placement', '')} · {cs.get('animation', '')}

### Editing Checklist (CapCut / Premiere Pro)
{recipe_md}

> **Preset:** `{pr.get('capcut_preset', '')}`

## 4. AI Video Generation Prompts

### Master Style Anchor
```text
{pr.get('master_style', '')}
```

### Thumbnail / Cover Prompt
```text
{pr.get('thumbnail_prompt', '')}
```

{chr(10).join(prompts_md)}

## 5. Instructions When Executing This Skill
When the user provides a new **Topic / Product / Story**:
1. Output **3 strong Hook options** adapting the Hook Formula above.
2. Write a **timestamped Script & Voiceover** matching the target duration and pacing.
3. Build a **Scene-by-Scene Storyboard table** (Visual shot, Camera move, Text Overlay, SFX).
4. Generate **copy-ready AI video prompts** (Veo / Kling / Runway) replacing `[TOPIC]` / `[SUBJECT]` consistently with the master style anchor.
5. Provide a concise **CapCut editing checklist**, **social caption**, and **relevant hashtags**.
"""


def generate_prompts_text(skill: dict[str, Any]) -> str:
    pr = skill.get("prompts", {})
    lines = [
        f"=== {skill.get('title_en') or skill.get('title')} ===",
        f"Platform: {skill.get('platform', '').upper()} | Aspect: {skill.get('metrics', {}).get('aspect_ratio', '')}",
        "",
        "[MASTER STYLE ANCHOR]",
        pr.get("master_style", ""),
        "",
        "[THUMBNAIL / COVER PROMPT]",
        pr.get("thumbnail_prompt", ""),
        "",
        "[CAPCUT / EDITING PRESET]",
        pr.get("capcut_preset", ""),
        "",
        "[SCENE-BY-SCENE AI VIDEO PROMPTS]",
    ]
    for sp in pr.get("scene_prompts", []):
        lines.extend(
            [
                "",
                f"--- {sp.get('scene', 'Scene')} ({sp.get('duration', '')}) ---",
                f"Veo 3 : {sp.get('veo', '')}",
                f"Kling : {sp.get('kling', '')}",
                f"Runway: {sp.get('runway', '')}",
            ]
        )
    return "\n".join(lines)


def _generate_pack_local(skill: dict[str, Any], params: dict[str, Any]) -> dict[str, Any]:
    topic = (params.get("topic") or "My Video Topic").strip()
    target_platform = (params.get("platform") or skill.get("platform") or "tiktok").lower()
    target_dur = int(params.get("duration_sec") or skill.get("metrics", {}).get("duration_sec") or 35)
    lang = params.get("language") or "bilingual"
    cta = (params.get("cta") or "").strip() or (
        "ចុច Follow និង Comment មតិរបស់អ្នកខាងក្រោម 👇" if lang != "en" else "Follow & comment your thoughts below 👇"
    )
    tone = (params.get("tone") or "Energetic & Authentic").strip()
    audience = (params.get("audience") or "General social viewers").strip()

    raw_vt = (params.get("visual_type") or "").strip()
    valid_ids = {st["id"] for st in VIDEO_STYLES}
    skill_vt = skill.get("visual_type") or detect_visual_type(f"{skill.get('title', '')} {skill.get('category', '')}", target_platform)
    resolved_vt = raw_vt if raw_vt in valid_ids else skill_vt
    v_style = get_video_style(resolved_vt)

    bp = skill.get("blueprint", {})
    pr = skill.get("prompts", {})
    vs = bp.get("visual_style", {})
    palette = vs.get("palette", ["#F5EFE6", "#D94826", "#17171A"])
    aspect = "16:9" if target_platform == "youtube" and target_dur >= 90 else "9:16"

    # Build 3 customized hooks
    raw_hooks = bp.get("hook_examples", [])
    hooks = []
    for h in raw_hooks[:3]:
        replaced = (
            h.replace("[ផលិតផល]", topic)
            .replace("[ប្រធានបទ]", topic)
            .replace("[សកម្មភាព]", topic)
            .replace("[គំនិតស្មុគស្មាញ]", topic)
            .replace("[TOPIC]", topic)
            .replace("[PRODUCT]", topic)
        )
        if lang == "en" and any("\u1780" <= c <= "\u17ff" for c in replaced):
            replaced = f"Stop scrolling — here is what most people get wrong about {topic}."
        hooks.append(replaced)
    if len(hooks) < 3:
        hooks.append(f"នេះជាអាថ៌កំបាំងពីក្រោយ {topic} ដែលអ្នកគួរដឹងភ្លាម!" if lang != "en" else f"Here is the real secret behind {topic}!")

    # Scale timeline beats to target duration
    src_beats = bp.get("structure", []) or _build_timeline_beats(target_dur, target_platform, skill.get("category", ""))
    count = len(src_beats)
    step = target_dur / max(count, 1)
    scenes = []
    for idx, beat in enumerate(src_beats):
        start_s = int(round(idx * step))
        end_s = target_dur if idx == count - 1 else int(round((idx + 1) * step))
        dur_s = max(2, end_s - start_s)
        stage = beat.get("stage", f"Scene {idx + 1}")
        goal = beat.get("goal", "")
        camera = beat.get("camera", "Clean cinematic framing")

        if lang == "en":
            vo = _english_vo_line(idx, count, topic, stage, cta)
            overlay = f"{topic[:24]} · {stage.split('/')[0].strip()}"
        elif lang == "km":
            vo = _khmer_vo_line(idx, count, topic, stage, cta)
            overlay = _khmer_overlay(idx, count, topic)
        else:
            vo = f"{_khmer_vo_line(idx, count, topic, stage, cta)}"
            overlay = f"{_khmer_overlay(idx, count, topic)}"

        model_prompt_veo = (
            f"{v_style['prompt_anchor']}. {aspect} shot for {topic} ({stage}): {camera}. "
            f"Cohesive palette {', '.join(palette[:3])}, {vs.get('lighting', 'natural editorial lighting')}, "
            f"no text overlays."
        )
        model_prompt_kling = (
            f"{v_style['prompt_anchor']}. {aspect} video depicting {topic} during {stage.split('/')[0].strip()}, "
            f"{camera}, smooth natural motion, {vs.get('color_grade', 'warm film grade')}."
        )
        model_prompt_runway = (
            f"{v_style['prompt_anchor']}. {aspect} shot focusing on {topic}, {camera}, balanced depth of field, "
            f"light matching {palette[0]} and {palette[1]}."
        )

        scenes.append(
            {
                "scene_no": idx + 1,
                "time": f"{format_mmss(start_s)} – {format_mmss(end_s)}",
                "duration_sec": dur_s,
                "stage": stage,
                "goal": goal,
                "voiceover": vo,
                "visual_direction": f"[{v_style['label_en']}] {camera} featuring {topic}",
                "text_overlay": overlay,
                "sfx": beat.get("sfx", "Subtle transition whoosh"),
                "prompts": {
                    "veo": model_prompt_veo,
                    "kling": model_prompt_kling,
                    "runway": model_prompt_runway,
                },
            }
        )

    raw_master = (
        pr.get("master_style", "")
        .replace("[TOPIC]", topic)
        .replace("[PRODUCT]", topic)
        .replace("[SUBJECT]", topic)
        .replace("[SCENE/SUBJECT]", topic)
    )
    master_prompt = (
        f"{v_style['prompt_anchor']}. {raw_master}"
        if resolved_vt != skill_vt or not raw_master
        else raw_master
    )
    raw_thumb = (
        pr.get("thumbnail_prompt", "")
        .replace("[TOPIC]", topic)
        .replace("[PRODUCT]", topic)
        .replace("[SUBJECT]", topic)
        .replace("[SCENE/SUBJECT]", topic)
    )
    thumb_prompt = (
        f"{v_style['prompt_anchor']}. {raw_thumb}"
        if resolved_vt != skill_vt or not raw_thumb
        else raw_thumb
    )

    clean_tag = re.sub(r"[^a-zA-Z0-9\u1780-\u17ff]+", "", topic.lower())[:20] or "video"
    style_tag = f"#{resolved_vt.replace('_', '')}"
    hashtags = [
        f"#{clean_tag}",
        style_tag,
        f"#{target_platform}",
        "#cambodia",
        "#videocreator",
        "#trending",
    ]

    caption = (
        f"{hooks[0]}\n\n"
        f"ប្រភេទវីដេអូ៖ {v_style['icon']} {v_style['label_km']}\n"
        f"នេះជារូបមន្តពេញលេញអំពី «{topic}» — សាកល្បងអនុវត្តតាមជំហានក្នុងវីដេអូនេះ! {cta}\n\n"
        f"{' '.join(hashtags)}"
        if lang != "en"
        else f"{hooks[0]}\n\nVideo Type: {v_style['label_en']}\nHere is the full breakdown of {topic}. {cta}\n\n{' '.join(hashtags)}"
    )

    return {
        "id": f"pack-{uuid.uuid4().hex[:8]}",
        "skill_id": skill["id"],
        "skill_title": skill["title"],
        "visual_type": resolved_vt,
        "visual_type_icon": v_style["icon"],
        "visual_type_label": f"{v_style['icon']} {v_style['label_km']}",
        "visual_type_en": v_style["label_en"],
        "topic": topic,
        "platform": target_platform,
        "aspect_ratio": aspect,
        "duration_sec": target_dur,
        "language": lang,
        "tone": tone,
        "audience": audience,
        "cta": cta,
        "generation_mode": "local_template",
        "title": f"{topic} — {v_style['label_en']} · {target_platform.upper()} ({format_mmss(target_dur)})",
        "hooks": hooks,
        "master_style_prompt": master_prompt,
        "thumbnail_prompt": thumb_prompt,
        "scenes": scenes,
        "editing_checklist": bp.get("editing_recipe", []),
        "capcut_preset": pr.get("capcut_preset", ""),
        "caption": caption,
        "hashtags": hashtags,
        "created_at": utc_now_iso(),
    }


def _khmer_vo_line(idx: int, total: int, topic: str, stage: str, cta: str) -> str:
    if idx == 0:
        return f"ឈប់សិន! ប្រសិនបើអ្នកកំពុងចាប់អារម្មណ៍ {topic} កុំរំលងវីដេអូនេះឲ្យសោះ..."
    if idx == total - 1:
        return f"សាកល្បងអនុវត្តជាមួយ {topic} ថ្ងៃនេះ! {cta}"
    if idx == 1:
        return f"មនុស្សភាគច្រើនជួបបញ្ហាដូចគ្នាពេលនិយាយដល់ {topic} ព្រោះយើងមិនទាន់ដឹងគន្លឹះសំខាន់។"
    if idx == 2:
        return f"មើលចំណុចនេះផ្ទាល់! ជាមួយ {topic} យើងឃើញលទ្ធផលច្បាស់ៗជា ៣ ដំណាក់កាល។"
    return f"ហើយចំណុចចុងក្រោយដែលធ្វើឲ្យ {topic} ខុសប្លែកគឺភាពសាមញ្ញ និងប្រសិទ្ធភាពភ្លាមៗ។"


def _english_vo_line(idx: int, total: int, topic: str, stage: str, cta: str) -> str:
    if idx == 0:
        return f"Wait — before you try {topic}, watch this quick breakdown."
    if idx == total - 1:
        return f"Ready to try {topic}? {cta}"
    if idx == 1:
        return f"Most people miss the key detail that makes {topic} actually work."
    if idx == 2:
        return f"Here is the proof in action — notice how {topic} solves this in seconds."
    return f"Put it together and the difference with {topic} speaks for itself."


def _khmer_overlay(idx: int, total: int, topic: str) -> str:
    clean = (topic or "").strip()
    if len(clean) > 34:
        cut = clean[:34].rsplit(" ", 1)[0]
        short = cut if len(cut) >= 12 else clean[:34]
    else:
        short = clean
    if idx == 0:
        return f"កុំរំលង! {short}"
    if idx == total - 1:
        return "Save & Comment 👇"
    if idx == 1:
        return "បញ្ហាធំបំផុត..."
    if idx == 2:
        return f"✓ ភស្តុតាងពិត · {short}"
    return "លទ្ធផលច្បាស់ភ្លាមៗ"


def generate_video_pack(
    skill: dict[str, Any],
    params: dict[str, Any],
    *,
    api_key: str = "",
    model: str = "gemini-2.5-flash",
) -> dict[str, Any]:
    """Generate a complete Video Production Pack using a saved Skill."""
    base_pack = _generate_pack_local(skill, params)
    if not api_key:
        return base_pack

    lang = base_pack["language"]
    lang_instruction = (
        "Write hooks, voiceover, text overlays, and social caption in natural fluent Khmer."
        if lang == "km"
        else "Write all dialogue, hooks, overlays, and captions in crisp natural English."
        if lang == "en"
        else "Write hooks, voiceover, and caption in natural Khmer (with optional clean English keywords); keep AI video generation prompts in crisp English."
    )

    v_style = get_video_style(base_pack.get("visual_type"))
    skill_md = generate_skill_markdown(skill)
    prompt = f"""Follow this reusable Video Creation Skill EXACTLY to create a complete, shoot-ready Video Production Pack for a brand-new topic.

--- SKILL SPECIFICATION ---
{skill_md}
--- END SKILL ---

New Video Brief:
- Topic / Product / Idea: {base_pack['topic']}
- Video Type / Visual Style (MUST follow strictly in every scene prompt): {v_style['icon']} {v_style['label_en']} — {v_style['prompt_anchor']}
- Target Platform: {base_pack['platform']} ({base_pack['aspect_ratio']})
- Target Duration: {base_pack['duration_sec']} seconds
- Tone: {base_pack['tone']}
- Target Audience: {base_pack['audience']}
- Call to Action: {base_pack['cta']}
- Language rule: {lang_instruction}

Return ONLY valid JSON with this exact structure:
{{
  "title": "Catchy video project title",
  "hooks": ["Hook 1", "Hook 2", "Hook 3"],
  "master_style_prompt": "Universal English AI video anchor prompt tailored to this topic",
  "thumbnail_prompt": "English thumbnail/cover image generation prompt tailored to this topic",
  "scenes": [
    {{
      "scene_no": 1,
      "time": "0:00 – 0:04",
      "duration_sec": 4,
      "stage": "Hook",
      "goal": "Short purpose",
      "voiceover": "Exact spoken voiceover line",
      "visual_direction": "Exact camera & shot direction",
      "text_overlay": "On-screen text (short)",
      "sfx": "Sound effect cue",
      "prompts": {{
        "veo": "Veo 3 prompt in English",
        "kling": "Kling prompt in English",
        "runway": "Runway prompt in English"
      }}
    }}
  ],
  "editing_checklist": ["Tip 1", "Tip 2", "Tip 3", "Tip 4", "Tip 5"],
  "capcut_preset": "Concise CapCut setting string",
  "caption": "Ready-to-post social media caption",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
}}
Ensure the total scene durations match ~{base_pack['duration_sec']} seconds cleanly."""

    try:
        ai_data = call_gemini_json(api_key, prompt, model=model)
        for key in ("title", "hooks", "master_style_prompt", "thumbnail_prompt", "scenes", "editing_checklist", "capcut_preset", "caption", "hashtags"):
            if ai_data.get(key):
                base_pack[key] = ai_data[key]
        base_pack["generation_mode"] = f"gemini_ai ({model})"
    except Exception as exc:
        base_pack["generation_warning"] = f"Gemini fallback to local skill engine: {exc}"

    return base_pack


def _format_srt_timestamp(seconds: float) -> str:
    ms_total = max(0, int(round(float(seconds) * 1000)))
    hrs, rem = divmod(ms_total, 3600000)
    mins, rem = divmod(rem, 60000)
    secs, ms = divmod(rem, 1000)
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def _parse_scene_range(time_str: str, fallback_start: float, fallback_dur: float) -> tuple[float, float]:
    matches = re.findall(r"(\d+):(\d{2})", str(time_str or ""))
    if len(matches) >= 2:
        start = int(matches[0][0]) * 60 + int(matches[0][1])
        end = int(matches[1][0]) * 60 + int(matches[1][1])
        if end > start:
            return float(start), float(end)
    dur = max(2.0, float(fallback_dur or 4.0))
    return fallback_start, fallback_start + dur


def generate_pack_srt(pack: dict[str, Any]) -> str:
    """Convert a generated video pack's timestamped voiceover into a CapCut-ready .SRT subtitle file."""
    scenes = pack.get("scenes") or []
    blocks: list[str] = []
    cursor = 0.0
    idx = 1

    for sc in scenes:
        start, end = _parse_scene_range(sc.get("time", ""), cursor, sc.get("duration_sec", 4))
        cursor = end
        text = re.sub(r"\s+", " ", str(sc.get("voiceover") or sc.get("text_overlay") or "").strip())
        if not text:
            continue
        # Split long lines into crisp readable captions
        if len(text) <= 56:
            cues = [text]
        else:
            parts = [p.strip() for p in re.split(r"(?<=[។!?,.])\s+", text) if p.strip()]
            cues = []
            buf = ""
            for p in parts:
                cand = f"{buf} {p}".strip()
                if len(cand) <= 60:
                    buf = cand
                else:
                    if buf:
                        cues.append(buf)
                    buf = p
            if buf:
                cues.append(buf)
        step = (end - start) / max(1, len(cues))
        for i, cue in enumerate(cues):
            cs = start + i * step
            ce = end if i == len(cues) - 1 else start + (i + 1) * step
            blocks.append(f"{idx}\n{_format_srt_timestamp(cs)} --> {_format_srt_timestamp(max(cs + 0.5, ce))}\n{cue}")
            idx += 1

    return "\n\n".join(blocks) + ("\n" if blocks else "")


VIDEO_STYLES: list[dict[str, str]] = [
    {
        "id": "3d_animation",
        "icon": "🧊",
        "label_km": "3D មានចលនា (Pixar / Blender)",
        "label_en": "3D Animation",
        "prompt_anchor": "Stylized 3D animated short film, Pixar and Blender Cycles render quality, expressive characters, soft global illumination, tactile subsurface scattering materials, rich depth of field, vibrant polished 3D motion",
        "pattern": r"3d|pixar|blender|cgi|unreal|octane|3d animation|តុក្កតា 3d|គំនូរ 3d",
    },
    {
        "id": "2d_cartoon",
        "icon": "🎨",
        "label_km": "គំនូរជីវចល 2D / Anime",
        "label_en": "2D Cartoon / Anime",
        "prompt_anchor": "Vibrant 2D hand-drawn cartoon animation and modern anime aesthetic, clean crisp line art, expressive cel-shading, dynamic smear frames, richly painted storybook backgrounds",
        "pattern": r"2d|anime|cartoon|manga|cel.?shad|គំនូរជីវចល|កាតូន|គំនូរមានចលនា|តុក្កតា",
    },
    {
        "id": "whiteboard_sketch",
        "icon": "✏️",
        "label_km": "គំនូរដៃ / ចរចរ / Whiteboard",
        "label_en": "Whiteboard / Hand-Drawn Sketch",
        "prompt_anchor": "Clean hand-drawn whiteboard explainer animation, black marker ink strokes sketching live on warm off-white textured paper, subtle coral and teal highlighter accents, educational doodle storytelling",
        "pattern": r"whiteboard|sketch|drawing|hand.?drawn|charcoal|pencil|គំនូរដៃ|គំនូរចរចរ|គូរ|ក្រដាស|សរសេរ",
    },
    {
        "id": "stick_doodle",
        "icon": "🖍️",
        "label_km": "គំនូរមនុស្សដំបង / Doodle",
        "label_en": "Stick Figure / Doodle",
        "prompt_anchor": "Playful minimalist stick-figure doodle animation, bold clean black marker characters with expressive faces on clean cream background, colorful pop accent arrows and icons",
        "pattern": r"stick.?fig|doodle|comic|មនុស្សដំបង|គំនូរកំប្លែង|គំនូរសាមញ្ញ",
    },
    {
        "id": "motion_graphics",
        "icon": "✨",
        "label_km": "Motion Graphics / Infographic",
        "label_en": "Motion Graphics / Infographic",
        "prompt_anchor": "Sleek modern flat motion graphics explainer animation, geometric vector icons, smooth kinetic glass cards, crisp data charts animating on beat",
        "pattern": r"motion.?graphic|infographic|after.?effects|kinetic|vector|ក្រាហ្វិក|diagram|chart",
    },
    {
        "id": "claymation",
        "icon": "🧱",
        "label_km": "តុក្កតាដីឥដ្ឋ / Stop-Motion",
        "label_en": "Claymation / Stop-Motion",
        "prompt_anchor": "Charming handcrafted claymation stop-motion animation, subtle fingerprints on sculpted polymer clay characters, miniature diorama sets, tactile macro depth of field",
        "pattern": r"clay|stop.?motion|plasticine|felt|miniature|ដីឥដ្ឋ|តុក្កតាដៃ",
    },
    {
        "id": "isometric_3d",
        "icon": "🎮",
        "label_km": "3D ហ្គេម / Isometric / Low-Poly",
        "label_en": "Isometric / Low-Poly 3D",
        "prompt_anchor": "Clean isometric 3D diorama animation, stylized low-poly game world architecture, floating miniature islands, playful pastel lighting, smooth orthographic camera glide",
        "pattern": r"isometric|low.?poly|game|voxel|minecraft|roblox|3d ហ្គេម",
    },
    {
        "id": "ai_cinema",
        "icon": "🎬",
        "label_km": "ភាពយន្ត AI ដូចពិត (Realistic AI)",
        "label_en": "Cinematic AI Realism",
        "prompt_anchor": "Ultra-realistic 35mm cinema AI film, natural skin and environment textures, atmospheric golden-hour volumetric lighting, smooth anamorphic dolly camera moves, organic film grain",
        "pattern": r"cinematic|ai film|realistic|sora|veo|kling|runway|35mm|ភាពយន្ត|ដូចពិត",
    },
    {
        "id": "live_action",
        "icon": "📹",
        "label_km": "វីដេអូថតផ្ទាល់ / មនុស្សពិត",
        "label_en": "Live-Action / Real Footage",
        "prompt_anchor": "Authentic live-action commercial footage shot on handheld camera, real-world natural daylight, genuine human movement and tactile textures",
        "pattern": r"review|unbox|vlog|live|product|coffee|food|shop|ថតផ្ទាល់|មនុស្សពិត|រីវីវ|លក់",
    },
    {
        "id": "talking_head",
        "icon": "🎙️",
        "label_km": "Talking Head / ពន្យល់មុខកាមេរ៉ា",
        "label_en": "Talking Head / Presenter",
        "prompt_anchor": "Crisp studio talking-head presenter setup, eye-level 35mm lens, softly blurred modern desk background with warm practical lamp",
        "pattern": r"talking.?head|podcast|interview|presenter|និយាយ|មុខកាមេរ៉ា|ផតខាស",
    },
]


def get_video_style(style_id: str | None) -> dict[str, str]:
    for st in VIDEO_STYLES:
        if st["id"] == style_id:
            return st
    return next(st for st in VIDEO_STYLES if st["id"] == "live_action")


def detect_visual_type(text: str, platform: str = "tiktok") -> str:
    src = str(text or "")
    for st in VIDEO_STYLES:
        if st["id"] in ("live_action", "talking_head"):
            continue
        if re.search(st["pattern"], src, re.I):
            return st["id"]
    th = next(st for st in VIDEO_STYLES if st["id"] == "talking_head")
    if re.search(th["pattern"], src, re.I):
        return "talking_head"
    if platform == "youtube":
        return "talking_head"
    if platform == "facebook":
        return "ai_cinema"
    return "live_action"
