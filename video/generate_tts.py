#!/usr/bin/env python3
"""Generate studio-grade narration WAV files & SRT subtitles via Gemini 3.8 Flash TTS.

Reads any storyboard JSON (e.g. web/storyboards/ep00_why_symmetry.json), synthesizes
each beat using `gemini-3.8-flash-tts` via the Gemini Interactions API (`v1beta`),
caches WAV files in `web/audio/<episode_id>/`, and emits:
  - `web/audio/<episode_id>/<beat_id>.wav` (24 kHz WAV, ready for browser + ffmpeg)
  - `web/audio/<episode_id>/manifest.json` (exact millisecond timings & chapters)
  - `video/output/<episode_id>.srt` (YouTube subtitles)
  - `video/output/<episode_id>_chapters.txt` (YouTube description chapters)

Zero external Python dependencies (pure Python 3 standard library).
API key is read securely from GEMINI_API_KEY env var, Windows User env, or local .env.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.request
import wave
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
DEFAULT_MODEL = "gemini-3.8-flash-tts"


def load_api_key() -> str:
    """Resolve GEMINI_API_KEY from process env, Windows User registry, or local .env."""
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    # Check Windows User environment variable (picks up freshly-run `setx` without restart)
    if sys.platform == "win32":
        try:
            import winreg

            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Environment") as reg:
                val, _ = winreg.QueryValueEx(reg, "GEMINI_API_KEY")
                if isinstance(val, str) and val.strip():
                    return val.strip()
        except OSError:
            pass
    env_file = REPO_ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "GEMINI_API_KEY":
                cleaned = v.strip().strip('"').strip("'")
                if cleaned:
                    return cleaned
    raise RuntimeError(
        "GEMINI_API_KEY not found. Set it with `setx GEMINI_API_KEY \"...\"` or in a gitignored `.env` file."
    )


def wav_duration_sec(wav_path: Path) -> float:
    with wave.open(str(wav_path), "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        return frames / float(rate)


def synthesize_beat_wav(
    text: str,
    style: str,
    voice: str,
    api_key: str,
    model: str = DEFAULT_MODEL,
) -> bytes:
    """Call Gemini 3.8 Flash TTS (Interactions API v1beta) and return WAV bytes."""
    payload: dict[str, Any] = {
        "model": model,
        "input": [
            {
                "type": "user_input",
                "content": [
                    {
                        "type": "text",
                        "text": text,
                        "annotations": [
                            {
                                "type": "speech_metadata",
                                "style": style,
                            }
                        ],
                    }
                ],
            }
        ],
        "response_format": {"type": "audio"},
        "generation_config": {
            "speech_config": [{"voice": voice}],
        },
        "store": False,
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        INTERACTIONS_URL,
        data=body,
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Gemini TTS HTTP {exc.code}: {err_body[:400]}") from exc

    # Extract last audio content block from steps[].content[]
    audio_b64: str | None = None
    for step in data.get("steps", []):
        if step.get("type") != "model_output":
            continue
        for block in step.get("content", []):
            if block.get("type") == "audio" and block.get("data"):
                audio_b64 = block["data"]
    if not audio_b64:
        raise RuntimeError(f"No audio block returned by Gemini TTS: keys={list(data.keys())}")
    return base64.b64decode(audio_b64)


def fmt_srt_time(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    h, rem = divmod(ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, millis = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{millis:03d}"


def fmt_chapter_time(seconds: float) -> str:
    total = int(seconds)
    m, s = divmod(total, 60)
    return f"{m}:{s:02d}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Synthesize storyboard narration via Gemini 3.8 Flash TTS.")
    parser.add_argument(
        "storyboard",
        nargs="?",
        default=str(REPO_ROOT / "web" / "storyboards" / "ep00_why_symmetry.json"),
        help="Path to storyboard JSON.",
    )
    parser.add_argument("--model", default=DEFAULT_MODEL, help="Gemini TTS model ID.")
    parser.add_argument("--voice", default=None, help="Override voice name (e.g. Kore, Puck, Charon).")
    parser.add_argument("--force", action="store_true", help="Re-synthesize cached WAV files.")
    args = parser.parse_args()

    sb_path = Path(args.storyboard).resolve()
    sb = json.loads(sb_path.read_text(encoding="utf-8"))
    ep_id = sb["episode_id"]
    voice = args.voice or sb.get("voice", "Kore")
    default_style = sb.get("default_style", "warm, clear, articulate math explainer")

    audio_dir = REPO_ROOT / "web" / "audio" / ep_id
    audio_dir.mkdir(parents=True, exist_ok=True)
    out_dir = REPO_ROOT / "video" / "output"
    out_dir.mkdir(parents=True, exist_ok=True)

    api_key: str | None = None
    manifest_beats: list[dict[str, Any]] = []
    srt_blocks: list[str] = []
    chapters: list[tuple[float, str]] = []
    seen_chapters: set[str] = set()
    cursor = 0.0

    for idx, beat in enumerate(sb["beats"], start=1):
        bid = beat["id"]
        wav_path = audio_dir / f"{bid}.wav"
        style = beat.get("style", default_style)

        if wav_path.exists() and not args.force:
            print(f"[{idx}/{len(sb['beats'])}] Cached WAV: {wav_path.name}")
        else:
            if api_key is None:
                api_key = load_api_key()
            print(f"[{idx}/{len(sb['beats'])}] Synthesizing {bid} via {args.model} (voice={voice})...")
            wav_bytes = synthesize_beat_wav(
                text=beat["narration"],
                style=style,
                voice=voice,
                api_key=api_key,
                model=args.model,
            )
            wav_path.write_bytes(wav_bytes)

        dur = wav_duration_sec(wav_path)
        post_pause = float(beat.get("post_pause", 0.6))
        start_t = cursor
        end_t = start_t + dur
        cursor = end_t + post_pause

        ch = beat.get("chapter", "")
        if ch and ch not in seen_chapters:
            seen_chapters.add(ch)
            chapters.append((start_t, ch))

        srt_blocks.append(
            f"{idx}\n{fmt_srt_time(start_t)} --> {fmt_srt_time(end_t)}\n{beat['narration']}\n"
        )
        manifest_beats.append(
            {
                "id": bid,
                "chapter": ch,
                "caption": beat["caption"],
                "narration": beat["narration"],
                "wav_file": str(wav_path.relative_to(REPO_ROOT)).replace("\\", "/"),
                "start_sec": round(start_t, 4),
                "audio_sec": round(dur, 4),
                "post_pause_sec": round(post_pause, 4),
                "total_sec": round(dur + post_pause, 4),
                "actions": beat.get("actions", []),
            }
        )
        print(f"    -> {dur:.2f}s audio + {post_pause:.2f}s pause (cumulative {cursor:.2f}s)")

    manifest = {
        "episode_id": ep_id,
        "title": sb["title"],
        "model": args.model,
        "voice": voice,
        "total_duration_sec": round(cursor, 4),
        "beats": manifest_beats,
    }
    manifest_path = audio_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    srt_path = out_dir / f"{ep_id}.srt"
    srt_path.write_text("\n".join(srt_blocks), encoding="utf-8")

    chap_lines = [f"{sb['title']}", "", "Chapters:"]
    for t, label in chapters:
        chap_lines.append(f"{fmt_chapter_time(t)} {label}")
    chap_lines += [
        "",
        "Try the interactive exact-integer playground yourself (zero installs):",
        "https://rrtrytcg.github.io/lie-algebras-from-zero/",
    ]
    chap_path = out_dir / f"{ep_id}_chapters.txt"
    chap_path.write_text("\n".join(chap_lines) + "\n", encoding="utf-8")

    print(f"\nDONE! Total narrated runtime: {cursor:.2f}s")
    print(f"  Manifest : {manifest_path}")
    print(f"  Subtitles: {srt_path}")
    print(f"  Chapters : {chap_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
