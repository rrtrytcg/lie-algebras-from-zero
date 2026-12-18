#!/usr/bin/env python3
"""One-command YouTube Lesson Producer for Lie Algebras from Zero.

Runs:
  1. `video/generate_tts.py` (Gemini 3.8 Flash TTS -> cached WAVs, SRT, chapters)
  2. `node video/render_video.mjs` (Chrome CDP 1080p Cinema Mode + ffmpeg MP4)
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

VIDEO_DIR = Path(__file__).resolve().parent
REPO_ROOT = VIDEO_DIR.parent


def main() -> int:
    parser = argparse.ArgumentParser(description="Produce a 1080p YouTube lesson MP4 from a storyboard JSON.")
    parser.add_argument(
        "storyboard",
        nargs="?",
        default=str(REPO_ROOT / "web" / "storyboards" / "ep00_why_symmetry.json"),
        help="Path to storyboard JSON.",
    )
    parser.add_argument("--voice", default=None, help="Optional Gemini TTS voice override (e.g. Kore, Puck, Charon).")
    parser.add_argument("--force-tts", action="store_true", help="Regenerate cached TTS audio files.")
    args = parser.parse_args()

    sb_path = Path(args.storyboard).resolve()
    sb = json.loads(sb_path.read_text(encoding="utf-8"))
    ep_id = sb["episode_id"]

    tts_cmd = [sys.executable, str(VIDEO_DIR / "generate_tts.py"), str(sb_path)]
    if args.voice:
        tts_cmd += ["--voice", args.voice]
    if args.force_tts:
        tts_cmd.append("--force")

    print("=== Stage 1/2: Gemini 3.8 Flash TTS Narration & Subtitles ===")
    subprocess.run(tts_cmd, check=True)

    print("\n=== Stage 2/2: 1920x1080 Chrome CDP Cinema Mode Recording + ffmpeg Mux ===")
    subprocess.run(["node", str(VIDEO_DIR / "render_video.mjs"), ep_id], check=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
