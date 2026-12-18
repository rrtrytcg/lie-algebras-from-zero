# Lie Algebras from Zero

An open-source, interactive, computation-first course on Lie algebras for complete beginners — built on **exact integer arithmetic** (zero floats), anchored in **graph Lie algebras** ($K_2$ / Heisenberg from Day 1), and audited under **MESHUGAH-1.1** + **MESHUGAH-1.1-PED**.

> **Current Slice (`v0.1.0-alpha.1`):** Shared convention spine, glossary, exact-integer `liezero` core, Prototype **Modules 0 and 1** (lessons, interactive notebooks, claim ledgers, certificates), deterministic PED mechanical checker, independent verification suite, auto-grader mutation suite, and Day-0 JupyterLite + Pyodide/`python-flint` smoke test.

## Launch in Your Browser (Zero Installs)

- **Interactive Course (Recommended for Beginners — No Coding / No IDE):** https://rrtrytcg.github.io/lie-algebras-from-zero/
- **Optional Python Lab (JupyterLite + Pyodide):** https://rrtrytcg.github.io/lie-algebras-from-zero/lab/index.html?path=START_HERE.ipynb
- **Day-0 Browser Smoke Test (`python-flint` WASM):** https://rrtrytcg.github.io/lie-algebras-from-zero/lab/index.html?path=smoke_test_pyodide_flint.ipynb

---

## Course Spine & Artifacts

- **Convention Map (Papers 1–4 & Lean 4 parity):** [`docs/convention_map.md`](docs/convention_map.md)
- **Glossary (Motivation "Why" + Definitions):** [`docs/glossary.md`](docs/glossary.md) ([JSON schema](docs/glossary.json))
- **Module Prerequisite DAG:** [`docs/prerequisites.json`](docs/prerequisites.json)
- **Human Beginner Testing Sheet (Section 9 Rubric):** [`docs/beginner_test_protocol.md`](docs/beginner_test_protocol.md)
- **Day-0 Browser Smoke Test (`python-flint` in Pyodide):** [`jupyterlite/smoke_test_pyodide_flint.ipynb`](jupyterlite/smoke_test_pyodide_flint.ipynb)

### Prototype Modules (Ready for Beginner Testing)

| Module | Lesson | Notebook | Claim Ledger | Audit Certificate |
|---|---|---|---|---|
| **Module 0: Why symmetry?** | [`lesson.md`](modules/module_00_why_symmetry/lesson.md) | [`notebook.ipynb`](modules/module_00_why_symmetry/notebook.ipynb) | [`ledger.yaml`](modules/module_00_why_symmetry/ledger.yaml) | [`certificate.yaml`](modules/module_00_why_symmetry/certificate.yaml) |
| **Module 1: Matrices as actions, commutators, and your first graph** | [`lesson.md`](modules/module_01_matrices_commutators_k2/lesson.md) | [`notebook.ipynb`](modules/module_01_matrices_commutators_k2/notebook.ipynb) | [`ledger.yaml`](modules/module_01_matrices_commutators_k2/ledger.yaml) | [`certificate.yaml`](modules/module_01_matrices_commutators_k2/certificate.yaml) |
| **Module 2: What a Lie algebra is** | [`lesson.md`](modules/module_02_what_a_lie_algebra_is/lesson.md) | [`notebook.ipynb`](modules/module_02_what_a_lie_algebra_is/notebook.ipynb) | [`ledger.yaml`](modules/module_02_what_a_lie_algebra_is/ledger.yaml) | [`certificate.yaml`](modules/module_02_what_a_lie_algebra_is/certificate.yaml) |
| **Module 3: Subalgebras, ideals, quotients, and the center** | [`lesson.md`](modules/module_03_subalgebras_ideals_center/lesson.md) | [`notebook.ipynb`](modules/module_03_subalgebras_ideals_center/notebook.ipynb) | [`ledger.yaml`](modules/module_03_subalgebras_ideals_center/ledger.yaml) | [`certificate.yaml`](modules/module_03_subalgebras_ideals_center/certificate.yaml) |
| **Module 4: Derived and lower central series** | [`lesson.md`](modules/module_04_derived_lower_central_series/lesson.md) | [`notebook.ipynb`](modules/module_04_derived_lower_central_series/notebook.ipynb) | [`ledger.yaml`](modules/module_04_derived_lower_central_series/ledger.yaml) | [`certificate.yaml`](modules/module_04_derived_lower_central_series/certificate.yaml) |
| **Module 5: Graph Lie algebras ($G \mapsto \mathfrak{n}_G$)** | [`lesson.md`](modules/module_05_graph_lie_algebras/lesson.md) | [`notebook.ipynb`](modules/module_05_graph_lie_algebras/notebook.ipynb) | [`ledger.yaml`](modules/module_05_graph_lie_algebras/ledger.yaml) | [`certificate.yaml`](modules/module_05_graph_lie_algebras/certificate.yaml) |

---

## Run the Full MESHUGAH-1.1 + PED Audit Locally (Zero External Dependencies)

```bash
python3 audit/ped_checker.py
python3 audit/independent_verify.py
python3 audit/mutation_test.py
```

All structured audit logs are written to [`outputs/hostile_audit/`](outputs/hostile_audit/).

## Build the Static In-Browser JupyterLite Site

```bash
pip install -r jupyterlite/requirements-build.txt
cd jupyterlite && jupyter lite build --config jupyter_lite_config.json
```

---

## Licensing & Attribution

- **Code, engine, and audit tooling (`src/`, `audit/`):** MIT License — see [`LICENSE`](LICENSE).
- **Course lessons, notebooks, and documentation:** CC BY 4.0 — see [`LICENSE-COURSE.md`](LICENSE-COURSE.md).
- **Citation metadata:** [`CITATION.cff`](CITATION.cff).
