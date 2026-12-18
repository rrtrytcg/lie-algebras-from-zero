#!/usr/bin/env python3
"""Pre-render deterministic SVG/HTML outputs for visual-only cells in prototype notebooks.

Keeps exercise/grader cells clean while ensuring visual learners immediately
see the 3D book flips, cyclic wheel, K_2 relay race, and K_2 vs sl_2 contrast
diagrams the moment they open a notebook — and can still re-run/edit every cell live.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

VISUAL_CELL_IDS = {
    "m0-visual-compare",
    "m0-sandbox",
    "m0-wheel",
    "m1-visual-relay",
    "m1-visual-contrast",
    "m2-visual-trap",
    "m3-visual-leak",
    "m4-visual-rulers",
    "m5-visual-graph",
    "m6-visual-vicinal",
    "m7-visual-h2",
    "m8-visual-snf",
    "m8-visual-h3",
}


def render_notebook(nb_path: Path) -> int:
    data = json.loads(nb_path.read_text(encoding="utf-8"))
    ns: dict[str, Any] = {}
    rendered = 0
    for cell in data.get("cells", []):
        if cell.get("cell_type") != "code":
            continue
        cid = cell.get("id", "")
        src = "".join(cell.get("source", []))
        if cid not in VISUAL_CELL_IDS:
            # Clear outputs on interactive exercise cells so learners run them fresh
            cell["outputs"] = []
            cell["execution_count"] = None
            continue
        lines = [ln for ln in src.splitlines() if ln.strip()]
        body = "\n".join(lines[:-1])
        last_expr = lines[-1]
        if body:
            exec(compile(body, f"{nb_path.name}:{cid}", "exec"), ns)  # noqa: S102
        val = eval(compile(last_expr, f"{nb_path.name}:{cid}", "eval"), ns)  # noqa: S307
        html = val._repr_html_()
        cell["execution_count"] = 1
        cell["outputs"] = [
            {
                "output_type": "execute_result",
                "execution_count": 1,
                "metadata": {},
                "data": {
                    "text/plain": [str(val)],
                    "text/html": [html],
                },
            }
        ]
        rendered += 1
    nb_path.write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8")
    return rendered


def main() -> None:
    total = 0
    for rel in (
        "modules/module_00_why_symmetry/notebook.ipynb",
        "modules/module_01_matrices_commutators_k2/notebook.ipynb",
        "modules/module_02_what_a_lie_algebra_is/notebook.ipynb",
        "modules/module_03_subalgebras_ideals_center/notebook.ipynb",
        "modules/module_04_derived_lower_central_series/notebook.ipynb",
        "modules/module_05_graph_lie_algebras/notebook.ipynb",
        "modules/module_06_derivations/notebook.ipynb",
        "modules/module_07_deformations_h2/notebook.ipynb",
        "modules/module_08_rigidity_lattices_k3/notebook.ipynb",
    ):
        count = render_notebook(REPO_ROOT / rel)
        print(f"Pre-rendered {count} visual cell(s) in {rel}")
        total += count
    print(f"Total pre-rendered visual cells: {total}")


if __name__ == "__main__":
    main()
