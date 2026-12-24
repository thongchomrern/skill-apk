"""FastAPI backend server for VideoSkill Studio."""

from __future__ import annotations

import base64
import io
import json
import os
import re
import shutil
import threading
import uuid
import zipfile
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from seed_skills import get_seed_skills
from skill_engine import (
    GEMINI_MODELS,
    VIDEO_STYLES,
    build_skill_with_gemini,
    build_skill_with_local_engine,
    detect_platform,
    detect_tools,
    extract_frames_with_ffmpeg,
    fetch_url_metadata,
    generate_pack_srt,
    generate_prompts_text,
    generate_skill_markdown,
    generate_video_pack,
    probe_video_with_ffprobe,
    test_gemini_key,
    utc_now_iso,
)

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
DATA_DIR = BASE_DIR / "data"
FRAMES_DIR = DATA_DIR / "frames"
UPLOADS_DIR = DATA_DIR / "uploads"
SKILLS_FILE = DATA_DIR / "skills.json"
PACKS_FILE = DATA_DIR / "packs.json"

DATA_DIR.mkdir(parents=True, exist_ok=True)
FRAMES_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

_lock = threading.Lock()


def _load_json_list(path: Path, seed_fn=None) -> list[dict[str, Any]]:
    if not path.exists():
        items = seed_fn() if seed_fn else []
        _save_json_list(path, items)
        return items
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return seed_fn() if seed_fn else []


def _save_json_list(path: Path, items: list[dict[str, Any]]) -> None:
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def _effective_api_key(header_key: str | None) -> str:
    k = (header_key or "").strip()
    if k:
        return k
    return os.environ.get("GEMINI_API_KEY", "").strip()


def _save_base64_frames(job_id: str, data_urls: list[str]) -> tuple[list[str], list[tuple[str, str]]]:
    """Persist browser-extracted JPEG/PNG frame data URLs to disk and return (public_paths, gemini_tuples)."""
    job_dir = FRAMES_DIR / job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    public_paths: list[str] = []
    gemini_tuples: list[tuple[str, str]] = []

    for idx, raw in enumerate((data_urls or [])[:8]):
        if not isinstance(raw, str) or "base64," not in raw:
            continue
        header, b64 = raw.split("base64,", 1)
        mime = "image/jpeg"
        ext = "jpg"
        if "image/png" in header:
            mime = "image/png"
            ext = "png"
        elif "image/webp" in header:
            mime = "image/webp"
            ext = "webp"
        try:
            binary = base64.b64decode(b64)
        except Exception:
            continue
        if len(binary) > 3_500_000:
            continue
        out_path = job_dir / f"frame_{idx + 1}.{ext}"
        out_path.write_bytes(binary)
        public_paths.append(f"/frames/{job_id}/frame_{idx + 1}.{ext}")
        gemini_tuples.append((mime, b64))

    return public_paths, gemini_tuples


def _read_frames_as_b64(file_paths: list[str]) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for p in file_paths[:8]:
        path = Path(p)
        if path.exists():
            b64 = base64.b64encode(path.read_bytes()).decode("ascii")
            out.append(("image/jpeg", b64))
    return out


# Initialize seed data on startup (and backfill visual_type + 3D preset once)
def _migrate_skills_file() -> None:
    from skill_engine import detect_visual_type

    items = _load_json_list(SKILLS_FILE, get_seed_skills)
    seed_map = {s["id"]: s for s in get_seed_skills()}
    changed = False
    for s in items:
        if not s.get("visual_type"):
            preset = seed_map.get(s.get("id"))
            s["visual_type"] = preset["visual_type"] if preset else detect_visual_type(f"{s.get('title','')} {s.get('category','')}", s.get("platform", "tiktok"))
            s["visual_type_source"] = "preset" if preset else "auto_detected"
            changed = True
    if not any(s.get("id") == "skill-3d-animation-explainer" for s in items):
        preset_3d = seed_map.get("skill-3d-animation-explainer")
        if preset_3d:
            items.insert(0, preset_3d)
            changed = True
    if changed:
        _save_json_list(SKILLS_FILE, items)


with _lock:
    _migrate_skills_file()
    _load_json_list(PACKS_FILE, lambda: [])

app = FastAPI(title="VideoSkill Studio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class UrlAnalyzeRequest(BaseModel):
    url: str
    title_hint: str = ""
    notes: str = ""
    visual_type: str = "auto"
    model: str = "gemini-2.5-flash"
    preferred_duration: int = 0


class FrameUploadAnalyzeRequest(BaseModel):
    filename: str = "uploaded-video.mp4"
    title_hint: str = ""
    notes: str = ""
    platform: str = "tiktok"
    visual_type: str = "auto"
    duration_sec: float = 0
    width: int | None = None
    height: int | None = None
    fps: int | None = 30
    avg_cut_sec: float | None = None
    palette: list[str] = Field(default_factory=list)
    frames_data_urls: list[str] = Field(default_factory=list)
    model: str = "gemini-2.5-flash"


class GenerateRequest(BaseModel):
    skill_id: str
    topic: str
    platform: str = ""
    visual_type: str = ""
    duration_sec: int = 0
    language: str = "bilingual"
    tone: str = "Authentic & High-Energy"
    audience: str = "General viewers"
    cta: str = ""
    model: str = "gemini-2.5-flash"


class KeyTestRequest(BaseModel):
    api_key: str


@app.get("/api/health")
def api_health():
    return {
        "ok": True,
        "tools": detect_tools(),
        "models": GEMINI_MODELS,
        "skills_count": len(_load_json_list(SKILLS_FILE, get_seed_skills)),
        "packs_count": len(_load_json_list(PACKS_FILE, lambda: [])),
    }


@app.get("/api/app/version")
def api_app_version(request: Request):
    """Serve latest Android APK release metadata and changelog for in-app updates."""
    version_file = STATIC_DIR / "downloads" / "version.json"
    if not version_file.exists():
        raise HTTPException(status_code=404, detail="version.json not found")
    data = json.loads(version_file.read_text(encoding="utf-8"))
    apk_url = str(data.get("apk_url") or "/downloads/VideoSkill-Studio.apk")
    if apk_url.startswith("/"):
        base = str(request.base_url).rstrip("/")
        data["apk_url"] = f"{base}{apk_url}"
    apk_path = STATIC_DIR / "downloads" / "VideoSkill-Studio.apk"
    data["apk_exists"] = apk_path.exists()
    data["apk_size_mb"] = round(apk_path.stat().st_size / (1024 * 1024), 2) if apk_path.exists() else 0
    return data


@app.post("/api/settings/test-key")
def api_test_key(req: KeyTestRequest):
    return test_gemini_key(req.api_key)


@app.get("/api/styles")
def api_list_styles():
    return {"styles": VIDEO_STYLES}


@app.get("/api/skills")
def api_list_skills(q: str = "", platform: str = ""):
    skills = _load_json_list(SKILLS_FILE, get_seed_skills)
    if platform and platform != "all":
        skills = [s for s in skills if s.get("platform", "").lower() == platform.lower()]
    if q.strip():
        needle = q.strip().lower()
        skills = [
            s
            for s in skills
            if needle in json.dumps(
                [s.get("title"), s.get("title_en"), s.get("summary"), s.get("category"), s.get("visual_type"), s.get("tags")],
                ensure_ascii=False,
            ).lower()
        ]
    return {"skills": skills}


@app.get("/api/skills/{skill_id}")
def api_get_skill(skill_id: str):
    skills = _load_json_list(SKILLS_FILE, get_seed_skills)
    for s in skills:
        if s["id"] == skill_id:
            return {"skill": s, "skill_md": generate_skill_markdown(s)}
    raise HTTPException(status_code=404, detail="Skill not found")


@app.put("/api/skills/{skill_id}")
async def api_update_skill(skill_id: str, request: Request):
    patch = await request.json()
    with _lock:
        skills = _load_json_list(SKILLS_FILE, get_seed_skills)
        for idx, s in enumerate(skills):
            if s["id"] == skill_id:
                allowed = ("title", "title_en", "summary", "summary_en", "platform", "visual_type", "visual_type_source", "category", "metrics", "blueprint", "prompts", "tags")
                for k in allowed:
                    if k in patch:
                        s[k] = patch[k]
                s["updated_at"] = utc_now_iso()
                skills[idx] = s
                _save_json_list(SKILLS_FILE, skills)
                return {"skill": s, "skill_md": generate_skill_markdown(s)}
    raise HTTPException(status_code=404, detail="Skill not found")


@app.delete("/api/skills/{skill_id}")
def api_delete_skill(skill_id: str):
    with _lock:
        skills = _load_json_list(SKILLS_FILE, get_seed_skills)
        new_skills = [s for s in skills if s["id"] != skill_id]
        if len(new_skills) == len(skills):
            raise HTTPException(status_code=404, detail="Skill not found")
        _save_json_list(SKILLS_FILE, new_skills)
    return {"ok": True}


@app.post("/api/analyze/url")
def api_analyze_url(req: UrlAnalyzeRequest, x_gemini_key: str | None = Header(default=None)):
    raw_url = (req.url or "").strip()
    if not raw_url or not re.match(r"^https?://", raw_url, re.I):
        raise HTTPException(status_code=400, detail="Please enter a valid video URL starting with http:// or https://")

    meta = fetch_url_metadata(raw_url)
    platform = meta["platform"]
    title_hint = (req.title_hint or "").strip() or meta.get("title") or ""
    duration_sec = meta.get("duration_sec") or req.preferred_duration or 0
    combined_notes = "\n".join(filter(None, [req.notes.strip(), meta.get("description", "").strip()]))
    api_key = _effective_api_key(x_gemini_key)
    ai_warning = ""

    if api_key:
        try:
            skill = build_skill_with_gemini(
                api_key=api_key,
                model=req.model,
                source_type="url",
                platform=platform,
                url=raw_url,
                title_hint=title_hint,
                creator=meta.get("creator", ""),
                notes=combined_notes,
                duration_sec=duration_sec,
                width=meta.get("width"),
                height=meta.get("height"),
                fps=meta.get("fps"),
                thumbnail=meta.get("thumbnail_url", ""),
                fetch_note=meta.get("fetch_note", ""),
                visual_type=req.visual_type,
            )
        except Exception as exc:
            ai_warning = f"Gemini fallback to local analysis: {exc}"
            skill = build_skill_with_local_engine(
                source_type="url",
                platform=platform,
                url=raw_url,
                title_hint=title_hint,
                creator=meta.get("creator", ""),
                notes=combined_notes,
                duration_sec=duration_sec,
                width=meta.get("width"),
                height=meta.get("height"),
                fps=meta.get("fps"),
                thumbnail=meta.get("thumbnail_url", ""),
                fetch_note=meta.get("fetch_note", ""),
                visual_type=req.visual_type,
            )
    else:
        skill = build_skill_with_local_engine(
            source_type="url",
            platform=platform,
            url=raw_url,
            title_hint=title_hint,
            creator=meta.get("creator", ""),
            notes=combined_notes,
            duration_sec=duration_sec,
            width=meta.get("width"),
            height=meta.get("height"),
            fps=meta.get("fps"),
            thumbnail=meta.get("thumbnail_url", ""),
            fetch_note=meta.get("fetch_note", ""),
            visual_type=req.visual_type,
        )

    if ai_warning:
        skill["analysis_note"] = ai_warning

    with _lock:
        skills = _load_json_list(SKILLS_FILE, get_seed_skills)
        skills.insert(0, skill)
        _save_json_list(SKILLS_FILE, skills)

    return {
        "skill": skill,
        "skill_md": generate_skill_markdown(skill),
        "meta": meta,
        "warning": ai_warning,
    }


@app.post("/api/analyze/frames")
def api_analyze_frames(req: FrameUploadAnalyzeRequest, x_gemini_key: str | None = Header(default=None)):
    """Analyze a video uploaded via browser-extracted keyframes, palette, duration & metadata."""
    job_id = uuid.uuid4().hex[:10]
    saved_frames, gemini_images = _save_base64_frames(job_id, req.frames_data_urls)
    api_key = _effective_api_key(x_gemini_key)
    ai_warning = ""

    if api_key:
        try:
            skill = build_skill_with_gemini(
                api_key=api_key,
                model=req.model,
                source_type="upload",
                platform=req.platform or "tiktok",
                filename=req.filename,
                title_hint=req.title_hint,
                notes=req.notes,
                duration_sec=req.duration_sec,
                width=req.width,
                height=req.height,
                fps=req.fps,
                palette=req.palette,
                avg_cut_sec=req.avg_cut_sec,
                images_b64=gemini_images,
                saved_frames=saved_frames,
                visual_type=req.visual_type,
            )
        except Exception as exc:
            ai_warning = f"Gemini fallback to local frame analysis: {exc}"
            skill = build_skill_with_local_engine(
                source_type="upload",
                platform=req.platform or "tiktok",
                filename=req.filename,
                title_hint=req.title_hint,
                notes=req.notes,
                duration_sec=req.duration_sec,
                width=req.width,
                height=req.height,
                fps=req.fps,
                palette=req.palette,
                avg_cut_sec=req.avg_cut_sec,
                saved_frames=saved_frames,
                visual_type=req.visual_type,
            )
    else:
        skill = build_skill_with_local_engine(
            source_type="upload",
            platform=req.platform or "tiktok",
            filename=req.filename,
            title_hint=req.title_hint,
            notes=req.notes,
            duration_sec=req.duration_sec,
            width=req.width,
            height=req.height,
            fps=req.fps,
            palette=req.palette,
            avg_cut_sec=req.avg_cut_sec,
            saved_frames=saved_frames,
            visual_type=req.visual_type,
        )

    if ai_warning:
        skill["analysis_note"] = ai_warning

    with _lock:
        skills = _load_json_list(SKILLS_FILE, get_seed_skills)
        skills.insert(0, skill)
        _save_json_list(SKILLS_FILE, skills)

    return {
        "skill": skill,
        "skill_md": generate_skill_markdown(skill),
        "warning": ai_warning,
    }


@app.post("/api/analyze/upload")
async def api_analyze_upload(
    file: UploadFile = File(...),
    title_hint: str = Form(""),
    notes: str = Form(""),
    platform: str = Form("tiktok"),
    visual_type: str = Form("auto"),
    model: str = Form("gemini-2.5-flash"),
    x_gemini_key: str | None = Header(default=None),
):
    """Direct multipart upload fallback using server-side ffprobe/ffmpeg when installed."""
    job_id = uuid.uuid4().hex[:10]
    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", file.filename or "video.mp4")
    dest = UPLOADS_DIR / f"{job_id}_{safe_name}"
    content = await file.read()
    if len(content) > 120 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Video exceeds 120 MB limit.")
    dest.write_bytes(content)

    probe = probe_video_with_ffprobe(dest)
    dur = float(probe.get("duration_sec") or 0)
    frame_files = extract_frames_with_ffmpeg(dest, FRAMES_DIR / job_id, dur, count=6) if dur > 0 else []
    saved_frames = [f"/frames/{job_id}/{Path(fp).name}" for fp in frame_files]
    gemini_imgs = _read_frames_as_b64(frame_files)
    api_key = _effective_api_key(x_gemini_key)

    try:
        if api_key:
            skill = build_skill_with_gemini(
                api_key=api_key,
                model=model,
                source_type="upload",
                platform=platform,
                filename=file.filename or safe_name,
                title_hint=title_hint,
                notes=notes,
                duration_sec=dur,
                width=probe.get("width"),
                height=probe.get("height"),
                fps=probe.get("fps"),
                images_b64=gemini_imgs,
                saved_frames=saved_frames,
                visual_type=visual_type,
            )
        else:
            skill = build_skill_with_local_engine(
                source_type="upload",
                platform=platform,
                filename=file.filename or safe_name,
                title_hint=title_hint,
                notes=notes,
                duration_sec=dur,
                width=probe.get("width"),
                height=probe.get("height"),
                fps=probe.get("fps"),
                saved_frames=saved_frames,
                visual_type=visual_type,
            )
    finally:
        # Remove raw uploaded video to save disk space once frames are extracted
        try:
            dest.unlink(missing_ok=True)
        except Exception:
            pass

    with _lock:
        skills = _load_json_list(SKILLS_FILE, get_seed_skills)
        skills.insert(0, skill)
        _save_json_list(SKILLS_FILE, skills)

    return {"skill": skill, "skill_md": generate_skill_markdown(skill)}


@app.post("/api/generate")
def api_generate(req: GenerateRequest, x_gemini_key: str | None = Header(default=None)):
    if not req.topic.strip():
        raise HTTPException(status_code=400, detail="Please enter a topic or product for the new video.")

    with _lock:
        skills = _load_json_list(SKILLS_FILE, get_seed_skills)
        target_skill = next((s for s in skills if s["id"] == req.skill_id), None)
        if not target_skill:
            raise HTTPException(status_code=404, detail="Skill not found")
        target_skill["usage_count"] = int(target_skill.get("usage_count", 0)) + 1
        target_skill["updated_at"] = utc_now_iso()
        _save_json_list(SKILLS_FILE, skills)

    api_key = _effective_api_key(x_gemini_key)
    pack = generate_video_pack(
        target_skill,
        req.model_dump(),
        api_key=api_key,
        model=req.model,
    )

    with _lock:
        packs = _load_json_list(PACKS_FILE, lambda: [])
        packs.insert(0, pack)
        packs = packs[:50]
        _save_json_list(PACKS_FILE, packs)

    return {"pack": pack, "skill": target_skill}


@app.get("/api/packs")
def api_list_packs(skill_id: str = ""):
    packs = _load_json_list(PACKS_FILE, lambda: [])
    if skill_id:
        packs = [p for p in packs if p.get("skill_id") == skill_id]
    return {"packs": packs}


@app.delete("/api/packs/{pack_id}")
def api_delete_pack(pack_id: str):
    with _lock:
        packs = _load_json_list(PACKS_FILE, lambda: [])
        new_packs = [p for p in packs if p["id"] != pack_id]
        _save_json_list(PACKS_FILE, new_packs)
    return {"ok": True}


@app.get("/api/packs/{pack_id}/export/srt")
def api_export_pack_srt(pack_id: str):
    packs = _load_json_list(PACKS_FILE, lambda: [])
    pack = next((p for p in packs if p["id"] == pack_id), None)
    if not pack:
        raise HTTPException(status_code=404, detail="Video pack not found")
    srt = generate_pack_srt(pack)
    filename = f"{pack_id}-captions.srt"
    return PlainTextResponse(
        srt,
        media_type="application/x-subrip; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/skills/{skill_id}/export/md")
def api_export_md(skill_id: str):
    skills = _load_json_list(SKILLS_FILE, get_seed_skills)
    skill = next((s for s in skills if s["id"] == skill_id), None)
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    md = generate_skill_markdown(skill)
    filename = f"{skill.get('slug', 'video-skill')}-SKILL.md"
    return PlainTextResponse(
        md,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/skills/{skill_id}/export/json")
def api_export_json(skill_id: str):
    skills = _load_json_list(SKILLS_FILE, get_seed_skills)
    skill = next((s for s in skills if s["id"] == skill_id), None)
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")
    filename = f"{skill.get('slug', 'video-skill')}.json"
    return JSONResponse(
        skill,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/skills/{skill_id}/export/zip")
def api_export_zip(skill_id: str):
    skills = _load_json_list(SKILLS_FILE, get_seed_skills)
    skill = next((s for s in skills if s["id"] == skill_id), None)
    if not skill:
        raise HTTPException(status_code=404, detail="Skill not found")

    slug = skill.get("slug", "video-skill")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(f"{slug}/SKILL.md", generate_skill_markdown(skill))
        zf.writestr(f"{slug}/blueprint.json", json.dumps(skill, ensure_ascii=False, indent=2))
        zf.writestr(f"{slug}/prompts.txt", generate_prompts_text(skill))
        zf.writestr(
            f"{slug}/README.md",
            f"# {skill.get('title_en') or skill.get('title')}\n\n"
            "Drop this folder into your AI agent's skills directory (or paste `SKILL.md` into Claude / ChatGPT / Antigravity) "
            "and tell it your new video topic!\n",
        )
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{slug}-skill-bundle.zip"'},
    )


# Mount static assets and extracted frames
app.mount("/frames", StaticFiles(directory=str(FRAMES_DIR)), name="frames")
app.mount("/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def serve_index():
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/{full_path:path}")
def serve_spa_fallback(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    candidate = STATIC_DIR / full_path
    if candidate.is_file() and str(candidate.resolve()).startswith(str(STATIC_DIR.resolve())):
        return FileResponse(str(candidate))
    return FileResponse(str(STATIC_DIR / "index.html"))
