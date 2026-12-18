#!/usr/bin/env python3
"""Stage a clean directory tree for `jupyter lite build`.

Copies `src/liezero` both into `src/liezero` AND directly alongside each
module's `notebook.ipynb` so `from liezero import ...` works immediately on
cell 1 inside JupyterLite without requiring any manual `sys.path` setup cell.
"""

from __future__ import annotations

import shutil
from pathlib import Path

LITE_DIR = Path(__file__).resolve().parent
REPO_ROOT = LITE_DIR.parent
STAGE_DIR = LITE_DIR / "lite_content"


def ignore_junk(_directory: str, names: list[str]) -> set[str]:
    return {
        n
        for n in names
        if n == "__pycache__" or n.endswith(".pyc") or n == ".DS_Store" or n.startswith("._")
    }


def main() -> None:
    if STAGE_DIR.exists():
        shutil.rmtree(STAGE_DIR)
    STAGE_DIR.mkdir(parents=True)

    for rel in ("modules", "docs", "src"):
        shutil.copytree(REPO_ROOT / rel, STAGE_DIR / rel, ignore=ignore_junk)

    # Make `import liezero` work out-of-the-box in every notebook's working directory
    pkg_src = REPO_ROOT / "src" / "liezero"
    shutil.copytree(pkg_src, STAGE_DIR / "liezero", ignore=ignore_junk)
    for mod_dir in (STAGE_DIR / "modules").iterdir():
        if mod_dir.is_dir():
            shutil.copytree(pkg_src, mod_dir / "liezero", ignore=ignore_junk)

    for nb in ("START_HERE.ipynb", "smoke_test_pyodide_flint.ipynb"):
        shutil.copy2(LITE_DIR / nb, STAGE_DIR / nb)

    print(f"Staged JupyterLite content in {STAGE_DIR}")


if __name__ == "__main__":
    main()
