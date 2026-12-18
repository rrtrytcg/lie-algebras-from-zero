#!/usr/bin/env python3
"""MESHUGAH-1.1-PED deterministic mechanical checker.

Checks:
  1. forward_prerequisite_edge (DAG acyclicity & monotonic numbering)
  2. terms_before_definition (glossary terms used in prose before introduced_in)
  3. missing_glossary_links (first use of a module's own terms links to glossary.md#<id>)
  4. code_symbols_before_intro (AST inspection of notebook cells vs preceding Markdown)
  5. motivation_why_structure (Motivation "Why" prompt preceded by a Failure/Problem section)
  6. notebook_execution (every prototype notebook executes cleanly and passes graders)
"""

from __future__ import annotations

import ast
import json
import re
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))


def strip_code_and_math_commands(md: str) -> str:
    """Remove fenced code blocks, inline code spans, and bibliographic Textbook anchor lines."""
    no_fenced = re.sub(r"```.*?```", " ", md, flags=re.DOTALL)
    no_inline = re.sub(r"`[^`]*`", " ", no_fenced)
    # Exclude bibliographic book/chapter titles on explicit '- **Textbook anchor:**' lines
    no_bib = re.sub(r"^- \*\*Textbook anchor:\*\*.*$", "", no_inline, flags=re.MULTILINE)
    # Remove markdown link URLs while preserving visible link text
    no_urls = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", no_bib)
    return no_urls


def term_regex(phrase: str) -> re.Pattern[str]:
    escaped = re.escape(phrase)
    return re.compile(rf"(?<![A-Za-z0-9_]){escaped}(?![A-Za-z0-9_])", flags=re.IGNORECASE)


def check_prerequisite_dag(prereqs: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    modules = {m["id"]: m for m in prereqs["modules"]}
    for mid, mod in modules.items():
        for dep in mod["prerequisites"]:
            if dep not in modules:
                errors.append(f"Module {mid} references unknown prerequisite {dep}.")
            elif dep >= mid:
                errors.append(
                    f"Forward or self prerequisite edge: Module {mid} depends on Module {dep}."
                )
    return errors


def extract_notebook_cells(nb_path: Path) -> list[dict[str, Any]]:
    data = json.loads(nb_path.read_text(encoding="utf-8"))
    return data.get("cells", [])


def extract_ast_identifiers(code: str) -> set[str]:
    tree = ast.parse(code)
    names: set[str] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Name):
            names.add(node.id)
        elif isinstance(node, ast.Attribute):
            names.add(node.attr)
        elif isinstance(node, ast.ImportFrom):
            for alias in node.names:
                names.add(alias.name)
    return names


def run_notebook_cells(nb_path: Path) -> list[str]:
    """Execute all code cells in a fresh namespace and check for runtime or [FAIL] grader failures."""
    import contextlib
    import io

    errors: list[str] = []
    cells = extract_notebook_cells(nb_path)
    ns: dict[str, Any] = {}
    for idx, cell in enumerate(cells):
        if cell.get("cell_type") != "code":
            continue
        source = "".join(cell.get("source", []))
        buf = io.StringIO()
        try:
            with contextlib.redirect_stdout(buf):
                exec(compile(source, f"{nb_path.name}:cell_{idx}", "exec"), ns)  # noqa: S102
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{nb_path.name} cell {idx} raised {type(exc).__name__}: {exc}")
            continue
        out_text = buf.getvalue()
        if "[FAIL]" in out_text:
            errors.append(f"{nb_path.name} cell {idx} printed grader [FAIL]: {out_text.strip()}")
    return errors


def audit_module(
    mod_info: dict[str, Any],
    glossary: list[dict[str, Any]],
    all_modules: dict[int, dict[str, Any]],
) -> dict[str, Any]:
    mid = mod_info["id"]
    slug = mod_info["slug"]
    mod_dir = REPO_ROOT / "modules" / slug
    lesson_path = mod_dir / "lesson.md"
    nb_path = mod_dir / "notebook.ipynb"

    lesson_text = lesson_path.read_text(encoding="utf-8")
    nb_cells = extract_notebook_cells(nb_path)
    nb_md_text = "\n\n".join(
        "".join(c.get("source", [])) for c in nb_cells if c.get("cell_type") == "markdown"
    )

    combined_prose = strip_code_and_math_commands(lesson_text + "\n\n" + nb_md_text)

    # 1. terms_before_definition: any glossary term with introduced_in > mid
    terms_before_def: list[dict[str, Any]] = []
    for entry in glossary:
        if entry["introduced_in"] > mid:
            candidates = [entry["term"], *entry.get("aliases", [])]
            for phrase in candidates:
                m = term_regex(phrase).search(combined_prose)
                if m:
                    terms_before_def.append(
                        {
                            "term_id": entry["id"],
                            "matched_phrase": m.group(0),
                            "introduced_in": entry["introduced_in"],
                            "used_in": mid,
                        }
                    )
                    break

    # 2. missing_glossary_links: every term with introduced_in == mid must link to glossary.md#<id>
    missing_links: list[str] = []
    for entry in glossary:
        if entry["introduced_in"] == mid:
            anchor = f"glossary.md#{entry['id']}"
            if anchor not in lesson_text:
                missing_links.append(entry["id"])

    # 3. code_symbols_before_intro: AST check of notebook code cells against preceding Markdown
    all_known_course_symbols: dict[str, int] = {}
    for other_id, other_mod in all_modules.items():
        for sym in other_mod.get("code_symbols_introduced", []):
            all_known_course_symbols[sym] = other_id

    code_symbols_before_intro: list[dict[str, Any]] = []
    seen_md_so_far = ""
    for idx, cell in enumerate(nb_cells):
        ctype = cell.get("cell_type")
        src = "".join(cell.get("source", []))
        if ctype == "markdown":
            seen_md_so_far += "\n" + src
        elif ctype == "code":
            used = extract_ast_identifiers(src)
            for sym in sorted(used):
                if sym not in all_known_course_symbols:
                    continue
                intro_mod = all_known_course_symbols[sym]
                if intro_mod > mid:
                    code_symbols_before_intro.append(
                        {
                            "symbol": sym,
                            "cell_index": idx,
                            "reason": f"Symbol belongs to future Module {intro_mod}",
                        }
                    )
                elif intro_mod == mid:
                    if not re.search(rf"(?<![A-Za-z0-9_]){re.escape(sym)}(?![A-Za-z0-9_])", seen_md_so_far):
                        code_symbols_before_intro.append(
                            {
                                "symbol": sym,
                                "cell_index": idx,
                                "reason": "Used in code cell before any preceding Markdown cell introduced it",
                            }
                        )

    # 4. motivation_why_structure: preceding failure/problem + Motivation "Why" prompt
    motivation_errors: list[str] = []
    failure_match = re.search(r"^##\s+1\.\s+The Failure", lesson_text, flags=re.MULTILINE)
    why_match = re.search(r'^##\s+\d+\.\s+Motivation\s+"Why"\s+Check', lesson_text, flags=re.MULTILINE)
    if not failure_match:
        motivation_errors.append("Missing '## 1. The Failure...' motivating problem section in lesson.md.")
    if not why_match:
        motivation_errors.append('Missing \'## N. Motivation "Why" Check\' section in lesson.md.')
    if failure_match and why_match and failure_match.start() >= why_match.start():
        motivation_errors.append("Motivating Failure section does not precede Motivation 'Why' Check.")

    # 5. Execute notebook end-to-end
    exec_errors = run_notebook_cells(nb_path)

    return {
        "module_id": mid,
        "slug": slug,
        "terms_before_definition": terms_before_def,
        "terms_before_definition_count": len(terms_before_def),
        "missing_glossary_links": missing_links,
        "code_symbols_before_intro": code_symbols_before_intro,
        "code_symbols_before_intro_count": len(code_symbols_before_intro),
        "motivation_structure_errors": motivation_errors,
        "notebook_execution_errors": exec_errors,
        "passed": (
            len(terms_before_def) == 0
            and len(missing_links) == 0
            and len(code_symbols_before_intro) == 0
            and len(motivation_errors) == 0
            and len(exec_errors) == 0
        ),
    }


def main() -> int:
    glossary = json.loads((REPO_ROOT / "docs" / "glossary.json").read_text(encoding="utf-8"))["terms"]
    prereqs = json.loads((REPO_ROOT / "docs" / "prerequisites.json").read_text(encoding="utf-8"))
    all_modules = {m["id"]: m for m in prereqs["modules"]}

    dag_errors = check_prerequisite_dag(prereqs)
    module_reports = [
        audit_module(m, glossary, all_modules)
        for m in prereqs["modules"]
        if m.get("status") == "prototype"
    ]

    overall_pass = len(dag_errors) == 0 and all(r["passed"] for r in module_reports)
    report = {
        "protocol": "MESHUGAH-1.1-PED",
        "dag_errors": dag_errors,
        "modules": module_reports,
        "passed": overall_pass,
    }

    out_dir = REPO_ROOT / "outputs" / "hostile_audit"
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "ped_report.json"
    out_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    print(json.dumps(report, indent=2))
    return 0 if overall_pass else 1


if __name__ == "__main__":
    raise SystemExit(main())
