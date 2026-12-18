#!/usr/bin/env python3
"""Generate a 16:9 YouTube thumbnail via Gemini Nano Banana 2.1 (`gemini-nano-banana-2.1`).

Reads GEMINI_API_KEY securely using `generate_tts.load_api_key()`.
Outputs a YouTube-ready 1280x720 JPG (guaranteed < 2 MB) plus full PNG in `video/output/`.
"""

from __future__ import annotations

import argparse
import base64
import json
import urllib.error
import urllib.request
from pathlib import Path

from generate_tts import load_api_key

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = Path(__file__).resolve().parent / "output"
INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"

DEFAULT_EP00_PROMPT = (
    "Studio-grade, ultra-high-contrast 16:9 widescreen YouTube thumbnail for a visual math "
    "series 'Lie Algebras from Zero' Episode 0. Modern 3Blue1Brown / Veritasium visual math "
    "aesthetic on a rich deep navy-slate background (#0f172a to #172554) with very subtle "
    "blueprint grid lines and clean cinematic teal and amber rim lighting. No clutter, no "
    "watermarks, no outer border. "
    "LEFT SIDE (45% width): At top-left a crisp bright teal rounded pill badge reading "
    "'LIE ALGEBRAS · EP. 0'. Below it, giant ultra-bold clean geometric sans-serif stacked "
    "headline: line 1 in crisp pure white 'ORDER', line 2 in glowing warm amber-gold 'MATTERS'. "
    "Below the headline, a sleek dark translucent glass pill containing crisp glowing bright-teal "
    "monospace math text: '[A, B] = AB − BA'. "
    "RIGHT SIDE (55% width): Two striking, sharp 3D isometric hardcover books floating cleanly "
    "against the dark background, visually comparing two 90-degree 3D rotations done in opposite "
    "orders. Both books have a rich teal front cover (#0f766e), warm amber spine (#d97706), and "
    "cream pages. The upper book stands tilted upright with a bright glowing crimson-red 3D arrow "
    "pointing downward from it and subtle curved teal motion-arc arrows around it. The lower book "
    "lies flat in a dramatically different orientation with its bright glowing crimson-red 3D arrow "
    "pointing diagonally upward-right. Between the two books floats a large, sharp glowing "
    "white-and-coral '≠' (not equal) symbol. CRITICAL: Do NOT put any extra words, labels, "
    "captions, or '90°' text anywhere on the right side — keep the right side purely visual "
    "(only the two books, arrows, and '≠'), and keep the bottom-right corner dark and empty so "
    "YouTube's video timestamp never covers anything. The ONLY text in the entire image must be: "
    "'LIE ALGEBRAS · EP. 0', 'ORDER', 'MATTERS', '[A, B] = AB − BA', and '≠', all spelled "
    "accurately and razor sharp."
)


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate a 16:9 YouTube thumbnail via Nano Banana 2.1.")
    parser.add_argument("--ep", default="ep00_why_symmetry", help="Episode prefix for output files.")
    parser.add_argument("--prompt", default=DEFAULT_EP00_PROMPT, help="Thumbnail visual prompt.")
    parser.add_argument("--size", default="1K", choices=["1K", "2K"], help="Nano Banana 2.1 image size.")
    args = parser.parse_args()

    api_key = load_api_key()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    payload = {
        "model": "gemini-nano-banana-2.1",
        "input": args.prompt,
        "response_format": {
            "type": "image",
            "aspect_ratio": "16:9",
            "image_size": args.size,
        },
        "store": False,
    }
    req = urllib.request.Request(
        INTERACTIONS_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
            "Api-Revision": "2026-05-20",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        err = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"Nano Banana 2.1 HTTP {exc.code}: {err[:400]}") from exc

    img_b64 = None
    for step in data.get("steps", []):
        if step.get("type") != "model_output":
            continue
        for block in step.get("content", []):
            if block.get("type") == "image" and block.get("data"):
                img_b64 = block["data"]
    if not img_b64:
        raise RuntimeError(f"No image block returned: keys={list(data.keys())}")

    png_path = OUT_DIR / f"{args.ep}_thumbnail.png"
    png_path.write_bytes(base64.b64decode(img_b64))

    # Also export exact 1280x720 YouTube-ready JPG (< 2 MB limit guaranteed)
    jpg_path = OUT_DIR / f"{args.ep}_thumbnail_1280x720.jpg"
    try:
        from PIL import Image

        with Image.open(png_path) as im:
            rgb = im.convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
            rgb.save(jpg_path, "JPEG", quality=92, optimize=True)
        print(f"Saved YouTube JPG (1280x720, {jpg_path.stat().st_size // 1024} KB): {jpg_path}")
    except Exception as exc:  # noqa: BLE001
        print(f"Warning: PIL JPG export skipped ({exc})")

    print(f"Saved full PNG ({png_path.stat().st_size // 1024} KB): {png_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
