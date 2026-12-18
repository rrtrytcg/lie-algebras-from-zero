---
description: Guardrails for Lie Algebras from Zero: beginner-first zero-IDE web UX, exact-integer arithmetic, visual-first explanations, and MESHUGAH-1.1-PED audit compliance.
---

# Lie Algebras from Zero — Course Guardrails

## Beginner-First UX & Visual-First Delivery
- Never force zero-prerequisite or non-math learners through a JupyterLab IDE cockpit as the primary entry point. Every Core Track module must be playable directly in the zero-IDE web app (`web/index.html`) with tactile buttons/grids and zero code syntax required; keep JupyterLite (`/lab/index.html`) linked as an optional **Python Lab**.
- Pair every core mathematical failure or contrast with a zero-dependency inline SVG/HTML visual driven by exact integer math (never hand-faked cartoons).
- Use plain Unicode (`90°`, `×`, `−`, `3 + 5 = 5 + 3`) for simple inline numbers/operators in student-facing prose and notebooks so nothing disappears if MathJax lags or text is copied; reserve `$...$` for multi-term formulas.
- Keep top navigation unclipped at `1280px` width (two-row sticky header with utility links on row 1 and module tabs on row 2) and prevent card action badges (`OPEN →`) from wrapping (`white-space: nowrap`).

## Zero-Setup Notebooks & Exact-Arithmetic Parity
- Never rely on a separate `sys.path` setup cell in student notebooks. Make every code cell self-contained (`from liezero import ...`), stage `liezero/` beside every module's `notebook.ipynb`, set `kernelspec.name` to `"python"` (`Python (Pyodide)`), and pre-render visual cells (`audit/render_notebook_outputs.py`) so diagrams appear immediately on load.
- Enforce exact integer / exact mod-`p` arithmetic (`IntMat`, `BasisAlgebra`, `web/engine.js`) with zero floating-point numbers in algebraic computations (floats allowed only in 2D screen projections).
- Every change to `web/engine.js` or `src/liezero/` must pass cross-language parity (`node audit/verify_web_engine.mjs`).

## MESHUGAH-1.1 + MESHUGAH-1.1-PED Release Gates
- Before committing any new or edited module, run and pass all four suites:
  1. `python3 audit/ped_checker.py` (`terms_before_definition = 0`, `code_symbols_before_intro = 0`, 0 missing glossary links, all notebooks execute cleanly with 0 `[FAIL]` grader outputs)
  2. `python3 audit/independent_verify.py` (independent representations; never reuse course engine internals)
  3. `python3 audit/mutation_test.py` (`0` insensitive mutants; every equivalent mutant explicitly justified)
  4. `node audit/verify_web_engine.mjs` + `node --check web/app.js`
- Verify every lesson/notebook "broken counterexample" (e.g., broken cocycle or broken derivation) mathematically fails the target check before publishing, and avoid adding everyday English words (like bare `"rigid"`) as `glossary.json` aliases without checking `ped_checker.py` across all modules.
- Never mark a module's `certificate.yaml` verdict as `ACCEPT` while any headline Motivation "Why" claim lacks live human no-background testing or any textbook reference sits in `Could Not Verify`; emit `INCOMPLETE AUDIT (NO P0 FOUND)`.
